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
from its signed upstream package repository, requires at least Nginx 1.30.8-r1,
and removes unused dynamic modules.
Its OpenSSL libraries require at least 3.5.10-r0 to cover CVE-2026-107494 and
CVE-2026-124709; the build fails if patched packages are unavailable.
Production and development runtime stages omit global npm/yarn tooling. Development
containers invoke the framework CLIs directly and retain watch mode; rebuild the
image after changing dependencies. Build stages retain npm to install the lockfiles.
Release publishing bypasses the build cache for the `production` and `ssr` runtime
stages so OS updates run on every release, while application build stages remain
cached. A fresh runner alone is insufficient because publishing imports the
GitHub Actions build cache. Release images are still deployed by immutable digest.
Rebuild with `--no-cache` when intentionally refreshing OS patches locally.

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

## Dependency version review — 2026-12-03

The review covers application lockfiles (including development dependencies),
production images on amd64 and arm64, development images on amd64, and workflow
actions. Versions are pinned in manifests/lockfiles, Dockerfiles and workflows.

| Component | Reviewed configuration |
| --- | --- |
| Node.js | 26.14.0 LTS; package engines restrict native development to the 26.x line |
| Angular framework/compiler | 22.3.2; CLI/build/SSR remain at their latest 22.3.0 releases |
| NestJS | 12.6.3 |
| TypeScript | 6.0.3; Angular 22 requires >=6.0.0 and <6.1.0 |
| Vitest / Node types | 5.1.2 / 26.6.11 |
| Nginx / Alpine OpenSSL | Minimum 1.30.8-r1 / 3.5.10-r0, plus available signed repository updates |
| Trivy | 0.77.0, pinned to its multi-architecture digest |
| GitHub Actions | setup-node 7.2.0; Pages configure/upload/deploy 6.0.0/5.0.0/5.0.1; all action references pinned to commit SHAs |

Both npm lockfile audits report zero known vulnerabilities at all severities.
The full-image scan snapshot is below; counts are package/advisory matches, not
independently exploitable issues. No ignore file or scanner suppression was added.

| Final images | All-severity findings per image | Findings with a vendor fix |
| --- | --- | --- |
| Nginx frontend, amd64/arm64 | 0 | 0 |
| Backend and SSR, amd64/arm64 | 242 (24 high, 1 critical, 113 medium, 95 low, 9 unknown) | 0 |
| Development backend/frontend, amd64 | 242 (same OS findings) | 0 |

This does **not** mean every component in the images is free of advisories:

- Full Trivy scans include Debian findings without available vendor fixes, which
  the release gate's existing `--ignore-unfixed` policy excludes. For example,
  util-linux CVE-2026-53613 requires local mount privileges/fstab configuration;
  the portfolio runs unprivileged with all capabilities dropped. Other findings
  still require individual exposure review and future vendor updates. The
  critical zlib CVE-2023-45853 is a source-package attribution: Debian states the
  affected MiniZip code is not built into Bookworm's zlib binary packages.
- Node 26.14.0 reports embedded OpenSSL 3.5.9. OS upgrades do not replace that
  statically linked copy. OpenSSL 3.5.10 fixes are queued upstream for the next
  Node 26.x release. This portfolio does not use OpenSSL QUIC, DANE or CMS/PKCS#7
  CRL verification, the features involved in the November advisories; this is an
  exposure assessment, not a claim that the embedded library is patched.
- The Node image's bundled npm contains Trivy findings in tar, glob and minimatch;
  the latest npm 12.2.3 bundle was checked and still ships those affected versions.
  Global npm/Yarn are removed after installation from development as well as
  production runtime images. npm remains build-time tooling, so its upstream
  fixes still need tracking; lockfile audits do not cover that global bundle.

References: [Node 26.14.0 release](https://nodejs.org/en/blog/release/v26.14.0),
[Angular compatibility](https://angular.dev/reference/versions),
[Nginx advisories](https://nginx.org/en/security_advisories.html),
[OpenSSL November advisory](https://openssl-library.org/news/secadv/20261124.txt),
[Node embedded OpenSSL update](https://github.com/nodejs/node/issues/67960),
[Debian zlib assessment](https://security-tracker.debian.org/tracker/CVE-2023-45853),
[Debian util-linux assessment](https://security-tracker.debian.org/tracker/CVE-2026-53613).
