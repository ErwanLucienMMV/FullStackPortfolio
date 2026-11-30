# Validation results

## Quality hardening — 30 November 2026

All eight audit gaps were addressed and independently checked by a second agent.
The independent pass also corrected Linux shell-script execution from Windows
checkouts through LF normalization and `.gitattributes` rules.

- Backend: ESLint and 51 tests passed. Frontend: ESLint and 77 tests passed;
  jsdom deferred content is now explicitly controlled without observer errors.
- Linux deployment/certificate regression tests: 8 passed. ShellCheck and
  checksum-verified official actionlint passed, including both updated workflows.
- Both explicit npm audits reported zero vulnerabilities. Content/fallback and
  package manifest/lockfile consistency checks passed.
- Both development Docker images built and Angular development compilation passed.
  All three final production images built; localized SSR compilation passed the
  new initial and total-JavaScript budgets.
- All three final production images passed the digest-pinned Trivy gate with
  zero fixable high/critical findings. OS and Nginx patches were installed, unused
  Nginx modules removed, and npm/yarn omitted from Node runtime stages.
- Final HTTPS smoke checks passed all twelve localized pages, API content, assets,
  redirects, 404s, matching CSP nonces on scripts/styles, and Angular's client nonce.
- Chromium passed no-JavaScript content, DOM reuse, transfer-cache reuse, both
  locales, menus, filters, every project diagram, and zero unintended CSP violations.
  Separate requests used different nonces; injected inline scripts without a
  nonce were demonstrably blocked.
- Throttling passed canonical, trailing-slash, case and percent-encoded contact
  URLs, even with a different forged forwarding IP on each request. Rejections
  supplied `Retry-After: 60`; content APIs stayed available. All test submissions
  were invalid bodies, so no contact messages were delivered.
- Runtime inspection confirmed non-root users, read-only filesystems, process
  limits and configured CPU/memory limits. DNS recovery passed after the backend
  was recreated at a verified different container IP.

These checks ran locally on amd64 Docker Desktop. Remote Actions execution,
publication/deployment and arm64 execution were not performed; CI is configured
to verify and scan the exact published images on amd64 and arm64 before deployment.

## Restoration — 26 November 2026

Restored production hosting, localized SSR and CI/CD are committed in `b7010fd`,
`a0076e2` and `b863561`. Content data and translation wording were left unchanged.
The English UI catalog was wrapped in Angular's standard locale/translations
structure to support compiled locale bundles.

### Completed locally

- Backend: 48 tests passed; frontend: 70 tests passed.
- Deployment/certificate regression tests: 8 passed. Deployment failure and rollback
  tests use a fake Docker transport to verify release transitions and commands.
- Production SSR compilation and client-side development compilation passed.
- Backend, Nginx and SSR production images built successfully, in sequence, with
  `--jobs=1`. Podman graph/run roots, build contexts, npm cache and dependencies
  were placed under `/tmp/portfolio-restore`; the workspace image store was unused.
- All three real containers passed their health checks. Non-root UIDs were 1000
  (backend/SSR) and 101 (Nginx); the SSR root filesystem was read-only.
- HTTPS on 9042 and plain HTTP redirecting on that same port passed with public
  certificate verification. Redirects preserved paths, port and query parameters.
- Smoke checks passed for all twelve localized pages, real API content, browser
  assets, mixed concurrent French/English requests and HTTP 404s.
- Chromium verified readable content without JavaScript, SSR DOM reuse, no duplicate
  initial journey API request, both locales, client navigation, menus and filters.
- SSR fallbacks passed with the API offline. Untrusted Host headers were rejected.
- Nginx recovered after the test backend changed IP, without restarting the proxy;
  the complete smoke check passed again.
- ShellCheck, actionlint, content/fallback equality and whitespace checks passed.

The frontend unit suite retains its existing jsdom IntersectionObserver warnings;
real Chromium hydration/interaction checks completed without application errors.
Isolated Podman health checks were run explicitly because this temporary store did
not receive automatic health-check scheduling from the desktop's default store.

### External steps

Local container verification used amd64. The workflow also builds and verifies
arm64 on GitHub runners. Remote workflow execution, registry publication and SSH
deployment require pushing the commits and configuring the GitHub/server settings
in [the production runbook](production.md). No production deployment was performed.
