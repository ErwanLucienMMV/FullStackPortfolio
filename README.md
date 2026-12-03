# Full Stack Portfolio

A bilingual portfolio presenting Erwan Maigne Montamat's projects, technical
skills and professional journey. Built with Angular and NestJS, it brings
together project case studies, architecture diagrams, downloadable documents
and GitHub activity in a responsive French and English interface.

## Explore the portfolio

- **Home** introduces the developer and highlights selected projects.
- **Journey** presents education and experience through a detailed timeline.
- **Projects** showcases 14 repositories, with category filters, pagination,
  technologies, source links and architecture diagrams.
- **Skills** presents technical skills and a GitHub language distribution.
- **Contact** offers LinkedIn, available CV downloads and, with the backend,
  a validated contact form.
- **About** describes the developer's approach and interests.

The interface includes lazy-loaded pages, loading skeletons, retry controls,
keyboard navigation and support for reduced motion. Language switching keeps
the current page, selected project and translated section anchor.

## How it is built

| Part | Role |
| --- | --- |
| `frontend/` | Angular application, localized UI and responsive styling |
| `backend/` | NestJS API for portfolio content, documents, contact delivery and GitHub statistics |
| `contracts/` | Shared TypeScript contracts and runtime validation rules |
| `backend/src/content/` | French/English content and project architecture diagrams |
| `deploy/` | Production deployment, certificates, smoke checks and rollback tooling |

The full stack deployment uses Angular server rendering, a NestJS API and an
Nginx HTTPS gateway. A separate static Angular build supports **GitHub Pages**,
using the same backend content, diagrams and supplied documents. Live GitHub
statistics and the contact form require the backend; the static site offers
direct contact through LinkedIn.

## Run locally

With Docker Compose:

```sh
docker compose up --build
```

Open the portfolio at <http://localhost:4200>. The API runs at
<http://localhost:3000>. Both applications support live reload.

For native development, use Node.js **26 LTS, version 26.14.0 or later in the 26.x line**, run `npm ci` in both
`backend/` and `frontend/`, then run `npm run start:dev` in the backend and
`npm start` in the frontend. The frontend development proxy connects to the API.

## GitHub Pages

The repository includes a dedicated build and deployment workflow. Select
**GitHub Actions** in the repository's **Settings → Pages**, then run the
**Angular GitHub Pages** workflow or push frontend/content changes to `master`.

To produce the static site locally:

```sh
cd frontend
npm ci
npm run build:pages
```

The artifact is written to `frontend/dist/pages/browser/`, with
`/FullStackPortfolio/` as the default base path. See the
[Pages guide](doc/github-pages.md) for root/custom-domain builds and validation.

## Documentation

- [Development guide](doc/development.md) — the original detailed README,
  including local setup, API integration, localization and testing.
- [GitHub Pages](doc/github-pages.md) — static content export, routing and deployment.
- [API endpoints and content](docs/endpoints.md) — payloads, content catalog and configuration.
- [Architecture and UML](docs/uml.md) — classes, contracts and request flows.
- [Production runbook](docs/production.md) — server deployment and rollback.
- [Quality and security](docs/quality.md) — shared contracts, checks and protections.
