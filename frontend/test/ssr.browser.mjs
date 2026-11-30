import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const base = (process.env.BASE_URL || 'https://localhost:9042').replace(/\/$/, '');
const browser = await chromium.launch({
  ...(process.env.CHROMIUM_EXECUTABLE ? { executablePath: process.env.CHROMIUM_EXECUTABLE, args: ['--no-sandbox'] } : {}),
});
try {
  // deploy/smoke.py independently verifies the self-signed TLS certificate.
  const noScript = await browser.newContext({ javaScriptEnabled: false, ignoreHTTPSErrors: true });
  for (const [path, expected] of [['/fr/parcours', 'Ingénieur d’études et développement'], ['/en/journey', 'Software Development Engineer']]) {
    const page = await noScript.newPage();
    assert.equal((await page.goto(base + path)).status(), 200);
    assert.ok((await page.locator('main').innerText()).includes(expected));
    await page.close();
  }
  const home = await noScript.newPage();
  await home.goto(base + '/en');
  assert.ok(await home.locator('app-project-collection .project-card').count() > 0, 'Deferred projects must render without JavaScript');
  await noScript.close();
  for (const locale of ['fr', 'en']) {
    const context = await browser.newContext({ ignoreHTTPSErrors: true });
    const page = await context.newPage();
    const errors = [], apiRequests = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => {
      if (message.type() === 'error' && /NG0\d+|hydration|content security policy/i.test(message.text())) errors.push(message.text());
    });
    page.on('request', request => {
      if (new URL(request.url()).pathname.startsWith('/api/')) apiRequests.push(request.url());
    });
    await page.route('**/api/stats/github', route => route.fulfill({
      json: { publicRepositories: 14, contributions: 42, mainLanguages: ['TypeScript'] },
    }));
    await page.addInitScript(() => {
      window.__cspViolations = [];
      document.addEventListener('securitypolicyviolation', event => window.__cspViolations.push(event.violatedDirective));
      const observer = new MutationObserver(() => {
        const heading = document.querySelector('main h1');
        if (heading) { window.__ssrHeading = heading; observer.disconnect(); }
      });
      observer.observe(document, { subtree: true, childList: true });
    });
    await page.goto(base + (locale === 'en' ? '/en/journey' : '/fr/parcours'));
    await page.waitForFunction(() => {
      const root = document.querySelector('app-root');
      return root && !root.hasAttribute('ngh') && window.__ssrHeading;
    });
    assert.equal(await page.evaluate(() => document.documentElement.lang), locale);
    assert.equal(await page.evaluate(() => window.__ssrHeading === document.querySelector('main h1')), true, 'Hydration must reuse the DOM');
    assert.deepEqual(apiRequests, [], 'Hydration must reuse transferred journey data');
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    await page.waitForFunction(() => document.querySelector('.menu-toggle')?.getAttribute('aria-expanded') === 'true');
    await page.setViewportSize({ width: 1280, height: 900 });
    const projectsPath = locale === 'en' ? '/en/projects' : '/fr/projets';
    await page.locator(`.main-navigation a[href="${projectsPath}"]`).click();
    await page.waitForURL(base + projectsPath);
    await page.locator('app-project-collection .project-card').first().waitFor();
    await page.getByRole('button', { name: /^Dev ?Ops$/ }).click();
    await page.waitForFunction(() =>
      document.querySelector('.filter-button.selected')?.textContent?.replace(/\s/g, '') === 'DevOps' &&
      document.querySelector('app-project-collection .collection-content')?.getAttribute('aria-busy') === 'false');
    assert.ok(await page.locator('.project-card').count() > 0);
    const catalog = await context.request.get(base + '/api/projets?locale=' + locale);
    assert.equal(catalog.status(), 200);
    for (const project of await catalog.json()) {
      await page.goto(base + projectsPath + '?project=' + encodeURIComponent(project.id));
      await page.locator('#case-study-title').waitFor();
      assert.equal(await page.locator('#case-study-title').innerText(), project.name);
      const diagram = page.locator('.architecture-image');
      await diagram.scrollIntoViewIfNeeded();
      await page.waitForFunction(() => {
        const image = document.querySelector('.architecture-image');
        return image instanceof HTMLImageElement && image.complete && image.naturalWidth > 0;
      });
      const diagramPath = `/api/diagrams/${project.id}.svg`;
      assert.equal(project.caseStudy?.diagramUrl, diagramPath);
      assert.equal(await diagram.getAttribute('src'), diagramPath);
      assert.equal(await diagram.locator('..').getAttribute('href'), diagramPath);
      assert.equal(await diagram.locator('..').getAttribute('target'), '_blank');
      const svg = await context.request.get(base + diagramPath);
      assert.equal(svg.status(), 200);
      assert.match(svg.headers()['content-type'], /^image\/svg\+xml/);
      assert.match(await svg.text(), /<svg\s/);
    }
    assert.deepEqual(errors, [], `${locale}: hydration/navigation errors`);
    assert.deepEqual(await page.evaluate(() => window.__cspViolations), [], `${locale}: CSP blocked application behavior`);
    const noncePolicies = await Promise.all([1, 2].map(async () => {
      const response = await context.request.get(base + projectsPath);
      assert.equal(response.status(), 200);
      return /'nonce-([^']+)'/.exec(response.headers()['content-security-policy'] || '')?.[1];
    }));
    assert.ok(noncePolicies.every(Boolean), 'HTML responses must carry nonce policies');
    assert.notEqual(noncePolicies[0], noncePolicies[1], 'Each HTML response must use a fresh nonce');
    await page.evaluate(() => {
      window.__untrustedScriptExecuted = false;
      const script = document.createElement('script');
      script.textContent = 'window.__untrustedScriptExecuted = true';
      document.body.append(script);
    });
    await page.waitForFunction(() => window.__cspViolations.includes('script-src-elem'));
    assert.equal(await page.evaluate(() => window.__untrustedScriptExecuted), false, 'CSP must block inline scripts without a nonce');
    await context.close();
  }
  console.log('SSR browser checks passed: no-JS content, DOM reuse, transfer cache, both locales, navigation, menus, filters, API-served diagrams, fresh CSP nonces, blocked unauthorized scripts.');
} finally { await browser.close(); }
