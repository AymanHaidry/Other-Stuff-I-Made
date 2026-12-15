# Skeyedier North — Manuscript

Manuscript is the word-processing application in Skeyedier North.

## Principles
- Local-first; no account, cloud dependency or subscription is required to write.
- The document is the centre of the experience.
- Prefer mature document libraries over home-grown file-format engines.
- Keep the interface restrained, fast and accessible.

## Development

From the repository root:

```bash
npm install
npm run dev:manuscript
npm run build
```

Or from this directory:

```bash
npm install
npm run dev
npm run test
npm run build
```

## Current implementation
- TipTap editor: headings, emphasis, lists, quotes, links, images and tables.
- Local document library in IndexedDB through Dexie.
- Debounced autosave with serialized writes and save flushing before document changes.
- DOCX, HTML and TXT import; DOCX, HTML and TXT export.
- Browser print dialog for PDF.
- Find/replace, focus mode, dark appearance, spellcheck and keyboard undo/redo.
- Service-worker app-shell caching for offline reopening.
- Unit tests for IndexedDB document persistence and validation.

## Not yet production-complete
- Real multi-page pagination, margins, page styles and section breaks.
- Reliable standalone PDF generation and ODT import/export.
- Headers, footers, page numbering, footnotes/endnotes, generated TOC and bookmarks.
- Comments, suggestions, track changes, outline/navigation and true tabs.
- Version history, backup/restore and a user-facing recovery experience.
- Image file upload, persistence and wrapping controls.
- Automated end-to-end coverage, accessibility review and real-device QA.
- DOCX fidelity and cross-browser/offline verification.

The current editor is a functional foundation, not a full Microsoft Word or Pages replacement.

## Data and privacy
Documents remain in the browser profile's IndexedDB. Clearing site data can remove them. Export important work until backup/restore and version history are implemented. The service worker caches the application shell; it does not upload document content.
