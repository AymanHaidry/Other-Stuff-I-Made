# Skeyedier North — Manuscript

The word-processing application in Skeyedier North. This source directory retains its historical name, `Continuum/`, to avoid breaking the existing Vercel project root configuration.

A local-first writing application, built as the first application in the Continuum office suite.

## Design principles
- SF Pro / native system typography, monochrome interface, generous whitespace.
- No required account, no cloud dependency, no subscription gate.
- The document itself is the centre of the experience.
- Mature open-source editing and document libraries rather than a home-grown text engine.

## Run locally
```bash
npm install
npm run dev
```

Build with `npm run build`.

## Current implementation
- TipTap rich-text editing: headings, bold, italic, underline, lists, quotes, links, images and tables.
- Local document library stored in IndexedDB through Dexie.
- Debounced autosave and device-local document recovery (documents remain after reload).
- Offline app-shell caching through a service worker in production.
- Find-next and replace-selected-text workflow.
- Import: DOCX, HTML, TXT.
- Export: DOCX, HTML, TXT; browser print dialog can save a PDF.
- Focus mode, dark appearance, mobile-responsive editor, spellcheck and keyboard undo/redo.
- Multiple documents in a local document list.

## Honest V2 status / remaining work
This is a functional foundation, not yet a full Microsoft Word / Pages replacement. The following requested features still need dedicated implementation and testing:
- Live multi-page pagination with draggable page breaks, page margins, page styles and section breaks. Current A4 canvas is a writing surface; print uses browser pagination.
- ODT import/export.
- Reliable PDF generation beyond the browser print pipeline.
- Header/footer editor, page numbering controls, footnotes/endnotes, generated table of contents and bookmarks.
- Comments, suggestions, track changes, outline/navigation panel and language selection.
- Version history snapshots, recovery UI, custom shortcuts and true multi-document tabs.
- Image upload persistence and wrapping controls.
- Cross-browser and real-device offline QA.

## Storage and privacy
Documents are stored in this browser profile's IndexedDB. Clearing site data can remove local documents. Export important work regularly until backup/sync and recovery snapshots are implemented. The service worker caches the application shell; it does not send document content to a server.

## Typography
The UI uses the native Apple system font stack where available. SF Pro is not redistributed; other platforms use their native system font fallback.
