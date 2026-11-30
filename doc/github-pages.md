# Angular on GitHub Pages

GitHub Pages serves the Angular portfolio as a static browser application. The
existing production build continues to provide localized server rendering for
the full stack deployment.

## Enable deployment

1. In GitHub, open **Settings → Pages → Build and deployment** and select
   **GitHub Actions** as the source.
2. Push changes to `master`, or run **Angular GitHub Pages** from the Actions tab.
3. Open the URL reported by the workflow's `github-pages` deployment environment.
   For this repository, the expected default address is
   <https://erwanlucienmmv.github.io/FullStackPortfolio/>.

The workflow builds and checks pull requests without deploying them. Pushes
touching frontend code, backend content, diagrams, documents, contracts or build
scripts rebuild the static site. Deployment uses the built-in `GITHUB_TOKEN` with
`pages: write` and `id-token: write`; no personal access token is needed. Repository
or environment protection rules may require an approval in GitHub.

The build reads the base path from `actions/configure-pages`, supporting both
repository Pages and a configured custom domain. Configure a custom domain and
HTTPS in GitHub's Pages settings before rerunning the workflow.

## Build and validate locally

Use the Node version required by `frontend/package.json`:

```sh
cd frontend
npm ci
npm run build:pages
npx playwright install chromium
npm run test:pages
```

`build:pages` exports backend content before building. It writes the deployable
files to `frontend/dist/pages/browser/`. The browser check starts its own static
server and verifies both languages, direct route entry, language switching with
project/anchor preservation, case-study diagrams, document downloads and the
404 screen. It also checks that the static app makes no `/api/` requests.

The default base is `/FullStackPortfolio/`. Override it for another repository
or a root/custom-domain deployment:

```sh
npm run build:pages -- /another-repository/
npm run build:pages -- /
```

CI supplies `PAGES_BASE_PATH` instead. The router, translations, assets, document
preview and language links all resolve below the configured base path.

Each supported French/English route and legacy redirect gets an `index.html`, so
opening or refreshing `/FullStackPortfolio/en/projects` works without a rewrite
server. Unknown paths load `404.html` and display Angular's localized 404 screen
with an HTTP 404 response. `.nojekyll` is included in the artifact.

## Content and backend features

Backend JSON remains the source of truth. After editing content or supplying a
document, regenerate frontend fallbacks from the repository root:

```sh
node scripts/sync-content.mjs
node scripts/check-content.mjs
```

Commit the updated `frontend/public/data/` JSON with the backend changes. The
export copies projects, journey and skills for both locales; it discovers the
same `resume.pdf`, `resume.docx` and `portfolio.pdf` filenames as the backend.
Only existing, nonempty document files appear in download metadata. The supplied
French CV is included; unavailable English documents remain `null`. No skill
ratings, project contributions or personal reflections are invented.

Diagrams and document files are copied into ignored generated directories under
`frontend/public/` at export/build time. Pages resolves fixture diagram links to
these static assets instead of `/api/diagrams/`. Changing or removing a document
and rerunning the exporter updates its metadata and removes obsolete downloads.

The Pages configuration selects fixture mode for all content and uses runtime
French/English translations. It does not need NestJS or a development proxy.
GitHub activity/language statistics display their existing offline state, and
the contact page directs visitors to LinkedIn. Deploy the full stack using the
[production runbook](../docs/production.md) for live statistics, server rendering
and contact delivery. GitHub Pages does not run Node servers or accept contact
webhooks. Never put webhook or GitHub credentials into Angular configuration.

References: [Angular deployment](https://angular.dev/tools/cli/deployment) and
[GitHub Pages custom workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
