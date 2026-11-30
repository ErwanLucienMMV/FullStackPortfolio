import { describe, expect, it } from 'vitest';
import { contentSecurityPolicy, secureHtml } from './security';

describe('SSR content security policy', () => {
  it('authorizes framework scripts/styles and client-created styles with the response nonce', () => {
    const html = secureHtml('<app-root></app-root><script type="module" src="main.js"></script><script>hydrate()</script><style>body{}</style>', 'fresh-nonce');
    expect(html).toContain('ngCspNonce="fresh-nonce"');
    expect(html.match(/nonce="fresh-nonce"/g)).toHaveLength(3);
    expect(contentSecurityPolicy('fresh-nonce')).toContain("script-src 'self' 'nonce-fresh-nonce'");
    expect(contentSecurityPolicy('fresh-nonce')).toContain("object-src 'none'");
    expect(contentSecurityPolicy('fresh-nonce')).not.toContain('unsafe-eval');
  });
});
