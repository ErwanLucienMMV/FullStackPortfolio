import { copyFile, mkdir, readFile, readdir, rm, stat, writeFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';

const root = new URL('../', import.meta.url);
const publicRoot = new URL('frontend/public/', root);

export async function documentMetadata(locale) {
  const metadata = { resumePdf: null, resumeDocx: null, portfolioPdf: null };
  for (const [key, name] of [['resumePdf', 'resume.pdf'], ['resumeDocx', 'resume.docx'], ['portfolioPdf', 'portfolio.pdf']]) {
    const source = new URL(`backend/documents/${locale}/${name}`, root);
    try {
      const info = await stat(source);
      if (info.isFile() && info.size > 0) {
        const [stem, extension] = name.split('.');
        metadata[key] = { url: `documents/${locale}/${name}`, filename: `${stem}.${locale}.${extension}` };
      }
    } catch (error) {
      if (error.code !== 'ENOENT') throw error;
    }
  }
  return metadata;
}

export async function syncContent() {
  await mkdir(new URL('data/', publicRoot), { recursive: true });
  for (const locale of ['fr', 'en']) {
    for (const resource of ['projects', 'journey', 'skills']) {
      const name = `${resource}.${locale}.json`;
      // Parse before copying so malformed source content cannot silently ship.
      JSON.parse(await readFile(new URL(`backend/src/content/data/${name}`, root), 'utf8'));
      await copyFile(new URL(`backend/src/content/data/${name}`, root), new URL(`data/${name}`, publicRoot));
    }
    const metadata = await documentMetadata(locale);
    await mkdir(new URL(`documents/${locale}/`, publicRoot), { recursive: true });
    for (const [key, name] of [['resumePdf', 'resume.pdf'], ['resumeDocx', 'resume.docx'], ['portfolioPdf', 'portfolio.pdf']]) {
      const target = new URL(`documents/${locale}/${name}`, publicRoot);
      if (metadata[key]) await copyFile(new URL(`backend/documents/${locale}/${name}`, root), target);
      else await rm(target, { force: true });
    }
    await writeFile(new URL(`data/documents.${locale}.json`, publicRoot), `${JSON.stringify(metadata, null, 2)}\n`);
  }
  const diagrams = new URL('backend/src/content/diagrams/', root);
  await mkdir(new URL('diagrams/', publicRoot), { recursive: true });
  for (const name of await readdir(diagrams)) {
    if (name.endsWith('.svg')) await copyFile(new URL(name, diagrams), new URL(`diagrams/${name}`, publicRoot));
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await syncContent();
  console.log('Frontend content, diagrams and documents exported from backend sources.');
}
