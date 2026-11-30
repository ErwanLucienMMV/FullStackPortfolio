const assert = require('node:assert/strict');
const { test } = require('node:test');
const { mkdtemp, mkdir, writeFile, rm, symlink } = require('node:fs/promises');
const { tmpdir } = require('node:os');
const { join } = require('node:path');
require('reflect-metadata');
const { NestFactory } = require('@nestjs/core');
const { ContentModule } = require('../dist/content/content.module');

test('bundled CV downloads survive empty runtime mounts while server overrides retain precedence', async t => {
  const directory = await mkdtemp(join(tmpdir(), 'portfolio-cv-'));
  const runtime = join(directory, 'runtime');
  const bundle = join(directory, 'bundle');
  const previous = { runtime: process.env.PORTFOLIO_DOCUMENTS_DIR, bundle: process.env.PORTFOLIO_BUNDLED_DOCUMENTS_DIR };
  process.env.PORTFOLIO_DOCUMENTS_DIR = runtime;
  process.env.PORTFOLIO_BUNDLED_DOCUMENTS_DIR = bundle;
  let app;
  t.after(async () => {
    await app?.close();
    for (const [key, value] of [['PORTFOLIO_DOCUMENTS_DIR', previous.runtime], ['PORTFOLIO_BUNDLED_DOCUMENTS_DIR', previous.bundle]]) {
      if (value === undefined) delete process.env[key]; else process.env[key] = value;
    }
    await rm(directory, { recursive: true, force: true });
  });
  for (const root of [runtime, bundle]) await mkdir(join(root, 'fr'), { recursive: true });
  for (const filename of ['resume.pdf', 'resume.docx']) await writeFile(join(bundle, 'fr', filename), `bundled ${filename}`);
  app = await NestFactory.create(ContentModule, { logger: false });
  await app.listen(0, '127.0.0.1');
  const base = await app.getUrl();
  const metadata = await (await fetch(`${base}/documents?locale=fr`)).json();
  for (const [name, key, type, disposition] of [
    ['resume.pdf', 'resumePdf', 'application/pdf', 'inline'],
    ['resume.docx', 'resumeDocx', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'attachment'],
  ]) {
    assert.equal(metadata[key].url, `/api/documents/files/fr/${name}`);
    const response = await fetch(`${base}/documents/files/fr/${name}`);
    assert.equal(response.status, 200);
    assert.equal(response.headers.get('content-type'), type);
    assert.equal(response.headers.get('content-disposition'), `${disposition}; filename="resume.fr.${name.split('.')[1]}"`);
    assert.equal(await response.text(), `bundled ${name}`);
  }
  assert.equal(metadata.portfolioPdf, null);
  assert.deepEqual(await (await fetch(`${base}/documents?locale=en`)).json(), { resumePdf: null, resumeDocx: null, portfolioPdf: null });
  const override = join(runtime, 'fr/resume.pdf');
  await writeFile(override, 'server override');
  assert.equal(await (await fetch(`${base}/documents/files/fr/resume.pdf`)).text(), 'server override');
  await writeFile(override, '');
  assert.equal((await fetch(`${base}/documents/files/fr/resume.pdf`)).status, 404);
  await rm(override);
  await symlink(join(bundle, 'fr/resume.pdf'), override);
  assert.equal((await fetch(`${base}/documents/files/fr/resume.pdf`)).status, 404);
  await rm(override);
  assert.equal(await (await fetch(`${base}/documents/files/fr/resume.pdf`)).text(), 'bundled resume.pdf');
});
