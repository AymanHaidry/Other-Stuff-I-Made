# Skeyedier North — Roadmap

## Repository and deployment state

- North is organised as a monorepo under `apps/`.
- Manuscript source: `apps/manuscript/`.
- Gateway source: `apps/north-gateway/`.
- Vercel project roots now point to those application directories.
- Production aliases remain attached to their existing projects. The `north-production` branch is being validated with preview deployments; it has not replaced the production branch.

## Gateway

- Four application entry points are represented.
- Manuscript opens the deployed editor.
- Matrix, Canvas and Archive remain clearly marked as coming soon.
- The Manuscript launch transition is decorative navigation, not an application runtime feature.

## Manuscript — hardening in progress

Implemented:
- TipTap rich-text editing and local IndexedDB storage through Dexie.
- Serialized document writes, explicit save flushing before switching documents, and error-aware save status.
- IndexedDB validation and compatibility with the existing `continuum-local` database so existing browser documents are retained.
- DOCX, HTML and TXT import; DOCX, HTML and TXT export; browser print-to-PDF.
- App-shell offline caching with network-first navigation and cached static assets.
- Unit tests for local document create/read/update and validation.
- Build now runs the test suite before TypeScript and Vite production compilation.

Still not production-complete:
- True pagination and page layout controls.
- Reliable PDF export beyond browser printing.
- ODT import/export.
- Headers/footers, page numbering, footnotes/endnotes, TOC and bookmarks.
- Comments, suggestions, track changes and document navigation.
- Version history, user-facing recovery and backup/restore.
- Image file upload, persistence and wrapping controls.
- Accessibility review and automated end-to-end tests.
- Real-device QA, especially Safari/iOS, offline recovery and DOCX round-trip fidelity.

## Matrix — readiness

**Not ready to launch.** There is no spreadsheet editor implementation yet.

Before Matrix can be called usable, it needs:
1. A real grid with cell selection, editing, copy/paste, fill, resizing and keyboard navigation.
2. Formula parsing and calculation with dependency updates and error handling.
3. Multiple sheets, row/column operations and reliable undo/redo.
4. Formatting, number/date formats, sorting, filtering and basic charts.
5. XLSX and CSV import/export with formula/value fidelity tested.
6. Local persistence, autosave, offline behaviour and recovery.
7. Accessibility, mobile behaviour, performance and real-file QA.

Use a mature spreadsheet engine/library rather than simulating a spreadsheet with an HTML table. Review capability and licensing before selection.

## Release sequence

1. Complete Manuscript reliability, data safety, pagination and interchange.
2. Validate with automated and real-browser workflows.
3. Release Manuscript only after the release gates below pass.
4. Build Matrix as a real spreadsheet application.
5. Define Canvas and Archive before implementation.

## Release gates

A feature is not complete because it compiles or appears in the interface. It must work with real documents, survive reloads and offline use where applicable, and be tested in supported browsers. Never replace the production deployment until the candidate is verified and a rollback path is confirmed.


## Desktop and release pipeline

- Tauri 2 Windows desktop shell is configured under `apps/manuscript/src-tauri/`.
- CI verifies web tests, TypeScript, production Vite build and npm audit.
- Windows CI builds an NSIS installer and uploads it as a workflow artifact.
- Version tags matching `manuscript-v*` create a draft GitHub Release with the installer.
- Releases remain unsigned until a Windows code-signing certificate is configured.
- The first desktop installer must be smoke-tested on a clean Windows machine before publication.

## Pagination implementation

- A4 visual pagination is integrated through the MIT-licensed `tiptap-pagination-plus` extension.
- Page size, margins, inter-page gap and page numbering are configured.
- The extension must be tested with long documents, large images, tables, undo/redo, DOCX round trips and print output before claiming full Word-like layout fidelity.
