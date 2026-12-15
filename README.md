# Skeyedier North

A focused, local-first office suite by Skeyedier.

## Applications

| Application | Purpose | Status |
|---|---|---|
| [Manuscript](apps/manuscript/) | Word processing | Active development; production hardening in progress |
| [Matrix](apps/matrix/) | Spreadsheets | Planned |
| [Canvas](apps/canvas/) | Presentations | Planned |
| [Archive](apps/archive/) | Document library | Planned |

The suite gateway is in [apps/north-gateway](apps/north-gateway/).

## Repository layout

- `apps/manuscript/` — React, Vite and TipTap writing application.
- `apps/north-gateway/` — static North application launcher.
- `packages/` — shared North code, introduced only when a real shared abstraction exists.
- `docs/` — architecture, product decisions and delivery roadmap.
- `experiments/legacy/` — preserved standalone experiments from the original repository.

## Local development

Requirements: Node.js 20 or newer and npm.

```bash
npm install
npm run dev:manuscript
npm run build
```

The gateway is a static site; open `apps/north-gateway/index.html` locally or deploy that directory.

## Engineering principles

- Local-first; no account or cloud service required to write.
- Documents stay in the browser's IndexedDB unless the user exports them.
- A feature is not complete because it renders or compiles: it must work with real documents and survive reloads.
- Keep application boundaries explicit. Shared packages should contain genuinely shared code, not become a dumping ground.
- Preserve working deployments while migrations are validated.

## Deployment roots

- Manuscript: `apps/manuscript`
- North gateway: `apps/north-gateway`

See [the roadmap](docs/ROADMAP.md) and [architecture notes](docs/architecture/north-monorepo.md).
