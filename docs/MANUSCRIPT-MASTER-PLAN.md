# MANUSCRIPT MASTER PLAN
## Binding implementation contract and release checklist

**Product:** Skeyedier North — Manuscript  
**Baseline branch:** `north-production`  
**Working branch:** `manuscript-phase1-complete`  
**Rule:** This document is the single source of truth for scope and completion. It supersedes informal feature summaries.

---

## 1. Non-negotiable rules

1. No scope drift. Work only on Manuscript until this plan is complete or the owner explicitly changes it.
2. Every item in the implementation audit's "Not implemented" sections remains in scope.
3. Never describe a feature as implemented merely because a button, menu item, schema field or placeholder exists.
4. Completion requires: user-facing workflow, persistence where appropriate, automated tests, manual interaction verification, and documentation.
5. A partial implementation must remain labelled PARTIAL and its missing behaviour must be listed.
6. No fake controls, dead-end menus, silent no-ops or "coming soon" features presented as working.
7. Existing behaviour is protected: create/open/edit, autosave, undo/redo, pagination, local storage, import/export and desktop packaging require regression coverage.
8. Preserve local-first use. Do not introduce mandatory accounts or cloud dependencies.
9. Keep changes in feature branches and reviewable PRs. Do not merge to `north-production` without explicit owner approval.
10. A passing build is not production readiness. Release claims require browser, mobile, offline, print, accessibility, file-compatibility and installer checks.

## 2. Fixed execution order

Do not skip ahead. Each phase must pass its exit gate before the next begins. Work can be split into as many PRs as needed, but no item may be silently dropped.

### Phase 0 — Correctness and baseline (FIRST)
- [x] Fix editor dialog mounting for Table, Image and Watermark.
- [x] Add per-document page colour presets and custom colour.
- [x] Persist page colour in IndexedDB.
- [x] Add a persistence regression test.
- [x] Verify table insertion dialog opens in a real browser.
- [x] Verify table settings, image settings and watermark dialogs open and close correctly.
- [x] Add browser end-to-end tests for create, open, edit, autosave, reload and return to library.
- [x] Add regression tests for undo/redo, word count, find/replace, import/export and pagination.
- [x] Fix every regression found before proceeding.
- [x] Fit the editor canvas to the viewport and remove horizontal overflow.
- [x] Apply page colour consistently to paginated pages and footer/header text.
- [x] Fix document reopening after a library appearance change.
- [x] Move Find & Replace into an animated accessible dialog.
- [x] Organise tools into Home, Insert and Layout ribbon tabs.
- [x] Add motion polish with reduced-motion support.

**Exit gate:** No known broken primary workflow; all editor dialogs have automated or documented manual verification.

### Phase 1 — Complete page layout
- [x] Paper size presets: A4, Letter, Legal and custom dimensions.
- [x] Portrait and landscape orientation.
- [x] User-editable top, bottom, left and right margins.
- [x] Page borders and page background presets (per-document paper colour and border).
- [ ] Section breaks.
- [ ] Section-specific page size, orientation and margins.
- [ ] Columns and column breaks.
- [x] Page-number controls: position, format (number / Page N / Page N of total), first-page visibility.
- [ ] Different first-page and odd/even page layouts (PARTIAL: first-page page-number visibility and alternating page-number placement; full header/footer variants remain outstanding).
- [ ] Keep-with-next and widow/orphan pagination controls.
- [ ] Print rendering for every layout option (PARTIAL: dynamic paper size and margins are applied to the browser print stylesheet; full print/PDF parity still requires browser QA).

**Exit gate:** Page layout settings persist per document/section and match in editor preview and print/PDF output.

### Phase 2 — Headers, footers and document structure
- [ ] Editable headers.
- [ ] Editable footers.
- [ ] Page number fields and total-page fields.
- [ ] First-page and odd/even header/footer variants.
- [ ] Automatic table of contents with updateable page references.
- [ ] Captions for tables, figures and images.
- [ ] Cross-references to headings, captions and numbered items.
- [ ] Document outline/navigation pane.

**Exit gate:** Fields update after edits and pagination changes; exported documents preserve supported structure.

### Phase 3 — Professional writing and review
- [ ] Comments anchored to document ranges.
- [ ] Comment threads, replies, resolve/reopen.
- [ ] Track Changes with insertions/deletions.
- [ ] Accept/reject individual changes and all changes.
- [ ] Author attribution and timestamps for revisions.
- [ ] Footnotes.
- [ ] Endnotes.
- [ ] Citations and bibliography/reference manager.
- [ ] Compare two document versions.
- [ ] Local version history and restore.
- [ ] Collaboration is not considered complete until conflict-safe multi-user editing exists; do not fake it with local comments.

**Exit gate:** Review state survives save/reload and DOCX export/import tests for supported constructs pass.

### Phase 4 — Tables, images and objects
- [ ] Merge and split table cells.
- [ ] Per-cell shading.
- [ ] Per-cell borders and border presets.
- [ ] Cell vertical alignment.
- [ ] Table positioning and indentation.
- [ ] Repeat table header rows across pages.
- [ ] Prevent/safely control row splitting across pages.
- [ ] Table formulas and calculations (or explicitly document a deliberate non-support decision before release).
- [ ] Image text wrapping and positioning.
- [ ] Image crop.
- [ ] Image captions, borders and replacement.
- [ ] Shapes and drawing objects.
- [ ] Text boxes.
- [ ] Charts.
- [ ] Equations.
- [ ] Diagram/SmartArt-like objects.

**Exit gate:** Objects remain editable, selectable, accessible and stable across pagination, save/reload and supported exports.

### Phase 5 — File compatibility and fidelity
- [ ] ODT import.
- [ ] ODT export.
- [ ] RTF import/export.
- [ ] Markdown import/export.
- [ ] Dedicated PDF export with predictable pagination and font handling.
- [ ] DOCX export beyond thin HTML conversion: styles, sections, headers/footers, page layout, tables, images, comments, tracked changes and notes as supported.
- [ ] DOCX import fidelity for the same constructs.
- [ ] DOCX round-trip fixture suite (import → inspect → export → re-import).
- [ ] Clear unsupported-feature warnings rather than silent data loss.
- [ ] Batch export.
- [ ] Portable backup/restore of the document library.

**Exit gate:** A representative compatibility suite passes; unsupported constructs are surfaced to the user, not silently discarded.

### Phase 6 — Productivity and document management
- [ ] Robust Find Next and Find Previous.
- [ ] Match case, whole word and regular-expression search.
- [ ] Cross-paragraph and cross-formatting-run replacement.
- [ ] Complete shortcut reference.
- [ ] User-configurable keyboard shortcuts.
- [ ] Built-in spellcheck with language selection and personal dictionary (browser-native spellcheck alone does not count).
- [ ] Grammar/style assistance with explicit offline/privacy behaviour, or clearly documented exclusion if it cannot be delivered reliably without a service.
- [ ] Templates.
- [ ] Named paragraph/character styles.
- [ ] Create, modify and manage styles with inheritance.
- [ ] Duplicate document.
- [ ] Folders and tags.
- [ ] Delete, recycle bin and restore.
- [ ] Backup/recovery workflow.
- [ ] Portable document library.
- [ ] Cloud sync and multi-device continuity are optional future scope only; local-first must remain fully usable without it.

**Exit gate:** Library and productivity workflows work with keyboard, pointer and touch where applicable.

### Phase 7 — Quality, accessibility and release
- [ ] Browser E2E suite for all primary workflows and dialogs.
- [ ] Mobile viewport and touch interaction QA.
- [ ] Offline cold-start, offline editing, reconnect and service-worker update QA.
- [ ] Print-to-PDF QA for long documents, page breaks, tables, images, colours and watermarks.
- [ ] Accessibility audit: keyboard-only, focus management, screen-reader labels, semantics, contrast and reduced motion.
- [ ] Windows install, upgrade, launch, file association (if supported), uninstall and clean-machine smoke tests.
- [ ] Installer signing and verifiable release process.
- [ ] Update delivery and rollback strategy.
- [ ] Performance profiling with large documents and media-heavy documents.
- [ ] Data-loss/recovery testing.
- [ ] Release notes and honest support/compatibility matrix.

**Exit gate:** All critical release checks pass and no known data-loss, dead-control or major accessibility defects remain.

---

## 3. Definition of status

- **NOT STARTED:** No working implementation.
- **IN PROGRESS:** Work has begun; not safe to claim as available.
- **PARTIAL:** A limited workflow exists; limitations must be stated.
- **IMPLEMENTED:** User workflow exists and persists correctly where required.
- **VERIFIED:** Automated checks and relevant manual/browser/device checks passed.
- **BLOCKED:** Cannot proceed; blocker and decision required are documented.

A feature must not be marked VERIFIED based only on a successful TypeScript compile or production build.

## 4. Current status at adoption

- Phase 0: VERIFIED — PR #5 and PR #6 merged; web quality gates and browser E2E passed on PR #6.
- Phase 1: IN PROGRESS on `manuscript-phase1-complete`; paper size, orientation, margins, borders/background and page-number controls are implemented, with section/column work still outstanding.
- Phases 2–7: NOT STARTED.
- The separate implementation audit remains the detailed feature inventory. This master plan controls order, gates and status.
- Existing web CI on the working branch passed: 8 unit tests, TypeScript, Vite production build and npm audit (0 vulnerabilities).
- Vercel preview built successfully.
- PR #6 web quality gates and browser E2E passed; Windows installer smoke build remains a separate running/release check.
- `north-production` remains the baseline for this feature branch; P0 is preserved. The full toolbar is restored without tabs on `manuscript-phase1-complete`.

## 5. Mandatory update procedure

At the end of every implementation batch:
1. Update this checklist with only evidence-backed status changes.
2. Update the implementation audit if the actual product state changes.
3. Record tests run and tests not run.
4. Record known defects and blockers.
5. Continue with the next unchecked item in the current phase; do not jump phases.
6. Do not call the product production-grade until Phase 7's exit gate passes.

**The plan remains binding across future Manuscript work in this project.**
