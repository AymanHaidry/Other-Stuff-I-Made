# Skeyedier

Independent technology company.

## Product family

### Skeyedier North
A focused, local-first office suite with four applications:

| App | Purpose | Status |
|---|---|---|
| **Manuscript** | Word processing and documents | Working V2 foundation; production hardening remains |
| **Matrix** | Spreadsheets | Not started |
| **Canvas** | Presentations and visual documents | Coming later |
| **Archive** | File and document library | Coming later |

The gateway lives in `SkeyedierGateway/`. The Manuscript Vite application currently lives in `Continuum/` because that was its original project directory; the folder name is historical, not the product name.

## Repository map

- `SkeyedierGateway/` — four-app North launcher and navigation.
- `Continuum/` — Manuscript application source (legacy directory name).
- `docs/ROADMAP.md` — implementation status and next milestones.
- `Intrucive.html`, `Intrucive (1).html` — older standalone experiments retained from the original repository.

## Branches

- `main` — original repository content; preserved and not used for North development.
- `continuum-v2` — earlier V2 development/deployment branch; retained as a fallback snapshot.
- `skeyedier-north` — organized Skeyedier North development branch.

Do not delete the legacy branches until the new production deployment and rollback path are verified. Vercel projects may still be configured to deploy from `continuum-v2`; changing that setting is a separate deployment step.

## Local development

Manuscript:
```bash
cd Continuum
npm install
npm run dev
```

The gateway is a static HTML page in `SkeyedierGateway/index.html`.

## Product principles

- Simple, restrained, and polished.
- Local-first and useful without a mandatory account.
- Mature libraries for complex document formats and spreadsheet calculations.
- No pretend controls: unfinished applications remain clearly marked as coming soon.
