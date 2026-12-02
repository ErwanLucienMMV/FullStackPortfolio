import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, isAbsolute, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const root = fileURLToPath(new URL('../dist/pages/browser/', import.meta.url));
const index = await readFile(resolve(root, 'index.html'), 'utf8');
const basePath = index.match(/<base href="([^"]+)"/)?.[1];
assert.ok(basePath, 'The static index must declare its base path');
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.pdf': 'application/pdf', '.woff2': 'font/woff2' };
const server = createServer(async (request, response) => {
  const pathname = new URL(request.url, 'http://localhost').pathname;
  if (!pathname.startsWith(basePath)) { response.writeHead(404).end(); return; }
  let filename = resolve(root, decodeURIComponent(pathname.slice(basePath.length)));
  const relativePath = relative(root, filename);
  if (isAbsolute(relativePath) || relativePath === '..' || relativePath.startsWith(`..${sep}`)) {
    response.writeHead(403).end(); return;
  }
  try {
    if ((await stat(filename)).isDirectory()) filename = resolve(filename, 'index.html');
    response.writeHead(200, { 'Content-Type': types[extname(filename)] ?? 'application/octet-stream' });
    response.end(await readFile(filename));
  } catch {
    response.writeHead(404, { 'Content-Type': 'text/html' });
    response.end(await readFile(resolve(root, '404.html')));
  }
});
await new Promise(ready => server.listen(0, '127.0.0.1', ready));
const origin = `http://127.0.0.1:${server.address().port}`;
const url = path => `${origin}${basePath}${path}`;
let browser;
try {
  browser = await chromium.launch({ headless: true });
  const page = await browser.newPage();
  const errors = [];
  const apiRequests = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', request => { if (new URL(request.url()).pathname.includes('/api/')) apiRequests.push(request.url()); });
  for (const [locale, routes] of [
    ['fr', ['', 'parcours', 'projets', 'competences', 'contact', 'a-propos']],
    ['en', ['', 'journey', 'projects', 'skills', 'contact', 'about']],
  ]) {
    for (const route of routes) {
      const response = await page.goto(url(`${locale}/${route}`));
      assert.equal(response.status(), 200, `Direct entry must exist: ${locale}/${route}`);
      await page.locator('h1').waitFor();
      assert.equal(await page.locator('html').getAttribute('lang'), locale);
      assert.equal(await page.locator('#main-navigation > a').first().textContent(), locale === 'en' ? 'Home' : 'Accueil');
      assert.ok(await page.locator('h1').textContent());
    }
  }
  await page.goto(url('fr/projets?project=full-stack-portfolio#etude-de-cas'));
  await page.locator('.architecture-image').waitFor();
  assert.equal(await page.locator('#case-study-title').textContent(), 'FullStackPortfolio');
  const diagram = page.locator('.architecture-image');
  assert.equal((await page.request.get(new URL(await diagram.getAttribute('src'), url('')).href)).status(), 200);
  const englishHref = await page.locator('a[hreflang="en"]').getAttribute('href');
  assert.equal(englishHref, `${basePath}en/projects?project=full-stack-portfolio#case-study`);
  await page.locator('a[hreflang="en"]').click();
  await page.waitForURL(url('en/projects?project=full-stack-portfolio#case-study'));
  assert.equal(await page.locator('html').getAttribute('lang'), 'en');
  await page.goto(url('fr/contact'));
  await page.locator('h1').waitFor();
  assert.equal(await page.locator('form').count(), 0, 'Static hosting must offer direct contact');
  assert.match(await page.locator('.contact-notice[role="status"]').textContent(), /nécessite le serveur backend/);
  await page.locator('#cv').scrollIntoViewIfNeeded();
  const download = page.locator('a[download="resume.fr.pdf"]');
  await download.waitFor();
  const pdfUrl = new URL(await download.getAttribute('href'), url(''));
  assert.ok(pdfUrl.pathname.startsWith(basePath));
  const pdf = await page.request.get(pdfUrl.href);
  assert.equal(pdf.status(), 200);
  assert.equal((await pdf.body()).subarray(0, 5).toString(), '%PDF-');
  assert.equal(await page.locator('iframe.cv-preview').getAttribute('src'), pdfUrl.href);
  await page.goto(url('en/contact'));
  assert.match(await page.locator('.contact-notice[role="status"]').textContent(), /requires the backend server/);
  await page.locator('#resume').scrollIntoViewIfNeeded();
  await page.locator('.cv-placeholder').waitFor();
  assert.equal(await page.locator('a[download]').count(), 0, 'Missing English documents must remain unavailable');
  await page.goto(url('projets?project=42matcha'));
  await page.waitForURL(url('fr/projets?project=42matcha'));
  await page.locator('.architecture-image').waitFor();
  assert.equal(await page.locator('#case-study-title').textContent(), '42matcha');
  const missing = await page.goto(url('en/unknown-page'));
  assert.equal(missing.status(), 404);
  await page.locator('h1').waitFor();
  assert.match(await page.locator('h1').textContent(), /404/);
  assert.deepEqual(apiRequests, [], 'Static mode must not request API routes');
  assert.deepEqual(errors, [], 'Browser must have no uncaught errors');
  console.log(`Pages browser checks passed for ${basePath}: FR/EN deep links, language switching, content, diagrams, CV and 404.`);
} finally {
  await browser?.close();
  await new Promise(done => server.close(done));
}
