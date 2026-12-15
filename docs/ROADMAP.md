# Skeyedier North — Roadmap

## Current state

### Gateway
- Four application entry points are represented.
- Manuscript links to the separately deployed editor.
- Matrix, Canvas, and Archive are intentionally marked as coming soon.
- The Manuscript launch transition is decorative navigation, not an application runtime feature.

### Manuscript
- TipTap rich-text editor and local IndexedDB document storage.
- Debounced autosave, basic recovery, offline app-shell cache.
- Basic DOCX/HTML/TXT import and DOCX/HTML/TXT export.
- Browser print-to-PDF workflow.
- Important gaps remain: true pagination, reliable PDF export, ODT, headers/footers, footnotes, TOC, comments, track changes, version history, and full cross-device QA.
- Word count code has been corrected, but its live UI behavior still needs verification in the deployed app.

## Matrix — readiness assessment

**Not ready to launch or claim as a working application.** There is currently no spreadsheet editor implementation in this repository.

Before Matrix can be called usable, it needs:
1. A real grid with cell selection, editing, copy/paste, fill, resizing, and keyboard navigation.
2. Formula parsing and calculation, including dependency updates and error handling.
3. Multiple sheets, row/column operations, and reliable undo/redo.
4. Formatting, number/date formats, sorting, filtering, and basic charts.
5. Import/export for XLSX and CSV, with formula/value fidelity tested.
6. Local persistence, autosave, offline behavior, and recovery.
7. Accessibility, mobile behavior, performance, and real-file QA.

The implementation should build on a mature spreadsheet engine/library rather than simulate a spreadsheet with a table. Library choice and licensing must be reviewed before implementation.

## Suggested sequence

1. Stabilize and verify Manuscript's core editing, word count, autosave, and import/export.
2. Build Matrix as a real spreadsheet application with a dedicated data model and calculation engine.
3. Integrate Matrix into the North shell and shared local document library.
4. Start Canvas and Archive only after their product requirements are defined.

## Release rule

A feature is not considered complete because it compiles or appears in the interface. It must work with real documents, survive reload/offline use where applicable, and be tested in supported browsers.
