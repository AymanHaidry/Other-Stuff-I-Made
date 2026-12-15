# North repository architecture

## Application boundaries

North is organised as a small monorepo. Each deployable application lives under `apps/` and owns its runtime, dependencies and build configuration.

- `apps/manuscript`: the local-first writing application. Vercel root: `apps/manuscript`.
- `apps/north-gateway`: static suite launcher. Vercel root: `apps/north-gateway`.
- Future applications get their own directories when implementation begins; placeholder directories are not created just to make the tree look complete.

## Shared packages

`packages/` is reserved for code used by at least two applications. Do not extract abstractions prematurely. Shared storage, file interchange and design primitives need explicit contracts and tests before becoming packages.

## Data ownership

Manuscript currently stores documents in browser IndexedDB. This means data is per browser profile and device. Clearing site data can erase local documents. Export and backup UX must make this limitation clear. No server-side document sync is implied by the gateway.

## Deployment migration

The legacy Vercel root directories were `Continuum` and `SkeyedierGateway`. The source folders have moved to `apps/manuscript` and `apps/north-gateway`. Update each Vercel project's root directory only after the new branch structure is present. Existing production deployments remain rollback points.

## Quality gates

A release candidate must pass:
1. TypeScript and production build.
2. Automated unit/integration tests for persistence and document operations.
3. Real browser checks for create, edit, autosave, reload, switch, import and export.
4. Offline/reconnect and browser storage failure checks.
5. Mobile Safari and desktop browser QA.
