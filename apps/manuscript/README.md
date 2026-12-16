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
- Document-first library screen; opening a file enters a separate writing workspace.
- TipTap editor: headings, emphasis, lists, quotes, links, images and pagination-aware resizable tables.
- Font family and font size controls for selected text.
- Automatic A4 pagination with page numbering and consistent margins.
- Local document library in IndexedDB through Dexie.
- Debounced autosave with serialized writes and save flushing before document changes.
- DOCX, HTML and TXT import; DOCX, HTML and TXT export.
- Browser print dialog for PDF.
- Find/replace, focus mode, dark appearance, spellcheck and keyboard undo/redo.
- Service-worker app-shell and runtime asset caching for offline reopening after an initial online visit.
- Unit tests for IndexedDB document persistence and validation.

## Not yet production-complete
- Browser-level verification of multi-page pagination, margins, page styles and section breaks.
- Reliable standalone PDF generation and ODT import/export.
- Headers, footers, page numbering, footnotes/endnotes, generated TOC and bookmarks.
- Comments, suggestions, track changes, outline/navigation and true tabs.
- Version history, backup/restore and a user-facing recovery experience.
- Image file upload, persistence and wrapping controls.
- Automated end-to-end coverage, accessibility review and real-device QA.
- DOCX fidelity and cross-browser/offline verification; imported/exported documents may not preserve every advanced Word feature.

The current editor is a functional foundation, not a full Microsoft Word or Pages replacement.

## Data and privacy
Documents remain in the browser profile's IndexedDB. Clearing site data can remove them. Export important work until backup/restore and version history are implemented. The service worker caches the application shell and same-origin assets as they are used; it does not upload document content. The first visit needs internet. Some on-demand import/export code may need to have been loaded once while online before it is available offline.


## Windows desktop app

Manuscript also ships as a Windows desktop application using Tauri 2 and the system WebView2 runtime.

### Requirements
- Node.js 22+
- Rust stable toolchain
- Windows 10/11 with WebView2 Runtime

### Run as a desktop app

```bash
npm install
npm run tauri:icons
npm run tauri:dev
```

### Build the Windows installer

```bash
npm install
npm run tauri:icons
npm run tauri:build
```

The NSIS setup executable is written to `src-tauri/target/release/bundle/nsis/`. The installer is per-user by default and does not require administrator privileges.

### CI/CD
- Pull requests and development pushes run the web tests, TypeScript build, security audit and Windows installer smoke build.
- The Windows installer is uploaded as a 14-day GitHub Actions artifact.
- Pushing a tag such as `manuscript-v2.1.0` runs release checks and creates a **draft** GitHub Release containing the NSIS installer. Publish the draft only after installing and testing it.

The desktop app stores its documents in the app's local WebView profile using IndexedDB. It does not sync documents to a cloud account. Clearing application data can remove local documents; export important work until backup/restore is implemented.

Windows installers are currently unsigned. Windows may show a SmartScreen warning until Skeyedier obtains and configures a code-signing certificate.
