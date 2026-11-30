import { copyFile, mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';
import { syncContent } from '../../scripts/sync-content.mjs';

const frontend = new URL('../', import.meta.url);
const requestedBase = process.argv[2] ?? process.env.PAGES_BASE_PATH ?? '/FullStackPortfolio/';
const basePath = `/${requestedBase.split('/').filter(Boolean).join('/')}/`.replace('//', '/');
if (!/^\/(?:[A-Za-z0-9._~-]+\/)*$/.test(basePath) || basePath.split('/').some(part => part === '.' || part === '..')) {
  throw new Error('Pages base path must be a URL path such as /FullStackPortfolio/ or /.');
}

await syncContent();
const build = spawnSync(process.execPath, [
  fileURLToPath(new URL('node_modules/@angular/cli/bin/ng.js', frontend)),
  'build', '--configuration=production,github-pages', '--base-href', basePath,
], { cwd: fileURLToPath(frontend), stdio: 'inherit' });
if (build.error) throw build.error;
if (build.status !== 0) process.exit(build.status ?? 1);

const output = new URL('dist/pages/browser/', frontend);
const index = new URL('index.html', output);
// Pages has no SPA rewrite server. Give every supported deep link a real entry.
const routes = [
  'fr', 'fr/parcours', 'fr/projets', 'fr/competences', 'fr/contact', 'fr/a-propos',
  'en', 'en/journey', 'en/projects', 'en/skills', 'en/contact', 'en/about',
  'parcours', 'projets', 'competences', 'contact', 'a-propos',
];
for (const route of routes) {
  const directory = new URL(`${route}/`, output);
  await mkdir(directory, { recursive: true });
  await copyFile(index, new URL('index.html', directory));
}
await copyFile(index, new URL('404.html', output));
await writeFile(new URL('.nojekyll', output), '');
console.log(`GitHub Pages artifact: ${fileURLToPath(output)} (base ${basePath})`);
