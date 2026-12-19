# Manuscript — implementation audit

Audit baseline: `north-production` at the start of this branch, followed by the fixes on this branch. This is a source-level implementation inventory, not a claim that every feature has passed browser, device, print, accessibility, or file-round-trip QA.

## Confirmed in the codebase

| Area | What exists | Qualification |
|---|---|---|
| Editing engine | TipTap / ProseMirror editor with paragraphs, headings, bold, italic, underline, block quotes, ordered and unordered lists | Core editing path exists; broad document compatibility is not guaranteed |
| Text formatting | Font family and size controls, text colour, highlight, subscript, superscript, alignment, line spacing | Font families depend on fonts installed on the device; highlight colour is fixed |
| Undo / redo | TipTap undo and redo controls | Needs real-document regression testing |
| Find / replace | Find first match, replace current selection, replace all within individual text nodes | Basic implementation only; not Word-grade search, no robust cross-node matching, no next-match navigation |
| Tables | Insert table, choose row/column count and header row, style and width; context actions for add row, add column, delete; resize support | Dialog was mounted only in the library branch, so editor controls could not display it. This branch moves the dialogs into the editor. Cell merge/split, shading, formulas and full table layout are absent |
| Images | PNG/JPEG/WebP/GIF insertion, image width, alignment and alt text | Stored as embedded data URLs; no crop, wrap, caption or image replacement workflow |
| Links | Add/edit/remove hyperlink via prompt | No full link management dialog |
| Pagination | PaginationPlus with per-document A4/Letter/Legal/custom dimensions, portrait/landscape, editable margins, page borders, paper colours, configurable page-number position/format, first-page visibility and alternating left/right page-number placement | Section breaks, section-specific page dimensions/margins, columns and column breaks are not implemented; print parity still needs real-browser QA |
| Page colour | Added on this branch: paper-tone presets and custom colour, persisted per document | Needs browser and print verification |
| Watermark | Text, colour, opacity, size and angle; printed via CSS | Preferences are device-wide localStorage values, not per-document; DOCX watermark export is absent |
| Word / character count | Live status-bar counts | Needs regression testing with tables and unusual whitespace |
| Local persistence | IndexedDB via Dexie; debounced autosave and save flush on page lifecycle events | Device-local only; no cloud sync, version history, backup/restore or recovery UI |
| Offline shell | Service worker caches app shell and same-origin script/style/image/font assets | Offline launch and update behaviour still require airplane-mode testing |
| Import | DOCX via Mammoth, HTML and TXT | ODT is not supported; DOCX conversion can lose unsupported formatting |
| Export | DOCX via the `docx` HTML converter, HTML and TXT | PDF is browser print-to-PDF, not a dedicated export pipeline; ODT export is absent; DOCX fidelity is not certified |
| Print | Browser print stylesheet hides editor chrome and prints paginated pages | Page breaks, margins, colours, watermarks and multi-page documents need print-to-PDF and physical-printer QA |
| Desktop | Tauri 2 configuration and Windows installer workflow exist in the repository | Installer signing, update delivery and real Windows installation/upgrade testing remain separate release tasks |
| Appearance | Light/dark application chrome and focus mode | Dark-mode paper/text contrast and device-specific layouts need QA |
| Tutorial | Five-step quick tour | Tour content must be kept aligned with the actual feature set |

## Not implemented — explicit feature gaps

### Document and page layout
- User-configurable paper size (A4, Letter, Legal, custom).
- Portrait/landscape orientation.
- Adjustable top, bottom, left and right margins.
- Page borders and page background presets beyond the page-colour control added on this branch.
- Section breaks and section-specific layout.
- Editable headers and footers.
- Automatic page-number field controls (placement, style, first-page options).
- Different first page / odd-even page layouts.
- Columns and column breaks.
- Keep-with-next, widow/orphan controls and advanced pagination rules.

### Professional writing and review
- Comments, replies, threads and comment resolution.
- Track Changes with accept/reject and author attribution.
- Footnotes and endnotes.
- Automatic table of contents with updateable page references.
- Captions and cross-references.
- Citations, bibliography and reference manager.
- Document outline/navigation pane.
- Compare documents and version history.
- Collaboration and simultaneous editing.

### Tables, media and objects
- Merge/split cells.
- Cell shading, per-cell borders, vertical alignment and table positioning.
- Repeat header rows across pages and row-splitting controls.
- Table formulas and spreadsheet-like calculations.
- Image text wrapping, crop, caption, border and replacement.
- Shapes, text boxes, drawing canvas, charts, equations and SmartArt-like objects.

### File compatibility and portability
- ODT import and export.
- Reliable DOCX round-trip fidelity for styles, sections, headers/footers, comments, tracked changes, footnotes, tables and embedded media.
- Dedicated PDF export with predictable font embedding and page rendering.
- RTF import/export.
- Markdown import/export.
- Batch export and document recovery from backup.

### Productivity and document management
- Robust Find Next / Find Previous, match case, whole-word and regular-expression search.
- Cross-paragraph and cross-formatting-run replacement.
- Custom keyboard-shortcut settings and a complete shortcut reference.
- Templates and reusable styles.
- Full paragraph/style management (named styles, modify style, style inheritance).
- Document deletion, restore/recycle bin, duplicate, folders and tags.
- Backup/restore and portable document library.
- Cloud sync and multi-device continuity (not part of the current local-first implementation).

### Quality and release work still required
- Automated component tests for every dialog and editor workflow.
- Browser end-to-end tests for create/open/edit/autosave/reload/import/export.
- Table insertion and table settings regression test.
- DOCX import/export fixture and round-trip tests.
- Offline cold-start and update-cache tests.
- Mobile viewport and touch interaction tests.
- Print-to-PDF tests for long documents, tables, images, page breaks and watermarks.
- Accessibility audit: keyboard-only navigation, focus trapping, screen-reader labels, contrast and reduced-motion checks.
- Windows install, upgrade, uninstall and clean-machine smoke tests.
- Signed installer and a tested update/release process.

## Known implementation caveats found during audit

1. The table, image and watermark modal JSX was inside the library-screen return. Those controls are triggered in the editor, so the editor could not render the dialogs. This branch relocates those dialogs into the editor return.
2. The previous implementation had no page-colour setting. This branch adds per-document page colour and a readable foreground colour.
3. The search/replace implementation is intentionally basic and must not be described as equivalent to Microsoft Word or LibreOffice Writer.
4. DOCX export is a thin HTML-to-DOCX conversion path. The existence of an export button does not mean high-fidelity DOCX compatibility.
5. The UI's native spellcheck attribute delegates to the browser; Manuscript does not ship its own spelling/grammar engine.
6. A successful TypeScript build or CI run does not prove mobile, accessibility, offline, print, or document-fidelity quality.

## Release rule

A feature may be labelled **implemented** only when its user-facing path exists and a relevant test verifies the behaviour. If only a control or partial code path exists, label it **partial**. Anything listed in the gap sections above remains **not implemented** until delivered and tested.


## Phase 1 implementation update — `manuscript-phase1-complete`

- The Home/Insert/Layout tab strip has been removed. The complete formatting toolbar is visible at once, with horizontal scrolling on narrow screens.
- Page setup persists page number position, number format, first-page visibility and alternating page-number placement with the document.
- Print now injects a temporary `@page` rule using the selected paper dimensions and margins instead of relying only on the old hard-coded A4 rule.
- Browser E2E coverage has been updated for the full toolbar, persisted page-number settings and print stylesheet values. These checks are pending CI execution.
- Remaining Phase 1 work: explicit section breaks, section-specific page size/orientation/margins, columns/column breaks, full first/odd/even page variants and end-to-end print parity.
