/** Nonces are generated per HTML response, including server-generated hydration scripts. */
export function secureHtml(html: string, nonce: string): string {
  return html
    .replace(/<app-root\b/i, `<app-root ngCspNonce="${nonce}"`)
    .replace(/<(script|style)\b(?![^>]*\bnonce\s*=)/gi, `<$1 nonce="${nonce}"`);
}

export function contentSecurityPolicy(nonce: string): string {
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}'`,
    `style-src 'self' 'nonce-${nonce}'`,
    // Angular binds chart widths, colors and other presentation attributes.
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' https: data:",
    "font-src 'self'",
    "connect-src 'self'",
    "frame-src 'self'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'self'",
  ].join('; ');
}
