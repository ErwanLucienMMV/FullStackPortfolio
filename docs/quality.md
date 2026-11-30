# Quality and security checks

Both applications consume the framework-independent `@portfolio/contracts` local
package in `contracts/`. API payload types, project categories, contact limits,
email rules, and control-character checks have a single source. Install from each
application directory with `npm ci`; keep the sibling `contracts/` directory.
Docker build commands use the repository root as their context:

```sh
docker build -f backend/Dockerfile.production -t portfolio-backend:test .
docker build -f frontend/Dockerfile.production -t portfolio-frontend:test .
docker build --target ssr -f frontend/Dockerfile.production -t portfolio-ssr:test .
```

Run `npm run lint`, `npm test`, and `npm run audit` in each application directory.
The audit gate includes development dependencies and fails for high/critical
advisories. Frontend production builds also enforce initial bundle limits of
50 kB warning / 75 kB error and total JavaScript limits of 500 kB / 650 kB, so
lazy loading cannot hide growth from the budget check.

CI scans all three production images using a digest-pinned Trivy scanner, failing
for high/critical vulnerabilities with available fixes. The release verification
jobs repeat the gate on the exact published images on amd64 and arm64.
Findings without a vendor fix do not block releases; inspect scanner reports and reassess exposure as fixes
become available. Run the same gate locally on Linux/Docker with:

```sh
bash scripts/scan-images.sh portfolio-backend:test portfolio-frontend:test portfolio-ssr:test
```

Runtime stages install OS security updates. The Nginx stage also updates the server
from its signed upstream package repository and removes unused dynamic modules.
Node runtime stages omit npm/yarn tooling; build and development stages retain it.
Release images are still deployed by immutable digest. Rebuild with `--no-cache`
when intentionally refreshing OS patches outside a fresh CI runner.

The separate weekly security workflow audits dependencies and rebuilds/scans
images without publishing or deploying. Dependabot checks application dependencies,
Dockerfiles (including the scanner), and GitHub Actions weekly. GitHub must have
Actions and Dependabot enabled for these workflows to run remotely.

Nginx rate-limits contact submissions per connecting client IP to five per minute,
with an immediate burst of three requests. URL case/trailing-slash variants share
the bucket; forwarded client headers supplied by visitors cannot change the key.
Rejected requests return 429 and `Retry-After: 60`. Other API endpoints are exempt.
This assumes Nginx is the public ingress, as in production Compose. If adding an
external proxy/CDN, configure trusted real-IP handling before relying on per-client
limits. The private NestJS port must remain unpublished.

SSR supplies a fresh random CSP nonce for every HTML response and authorizes the
server-generated scripts/styles and Angular's client-created styles. The policy
blocks unapproved inline scripts, objects, and third-party connections. Inline
style attributes remain allowed for Angular's chart/layout bindings. Smoke tests
check policy/nonce consistency, while Chromium checks hydration and navigation
without CSP violations. Run the contact throttle regression last on a disposable
stack because it deliberately consumes that client's submission allowance:

```sh
python3 deploy/security_smoke.py https://localhost:9042 --ca-file /path/to/fullchain.pem
```

Dependency failures log only controlled reason categories, HTTP status codes,
and known resource/locale values. URLs, bearer tokens, contact messages, upstream
bodies, arbitrary exception messages, and stacks are not serialized into these
diagnostics. Public error responses remain generic.

Production Compose caps process counts at 128 per service and supplies memory/CPU
defaults: Nginx 128 MiB / 0.5 CPU, SSR 512 MiB / 1 CPU, backend 256 MiB / 1 CPU.
Node heap caps leave room for native memory. Set `FRONTEND_MEMORY_LIMIT`,
`SSR_MEMORY_LIMIT`, `BACKEND_MEMORY_LIMIT` and the corresponding `*_CPU_LIMIT`
variables in the server `.env` after measuring real traffic. Adjust Node heap caps
alongside memory changes; Docker limits constrain total memory, not just JS heaps.
