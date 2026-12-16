import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Mark } from '@tiptap/core';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import { TablePlus, TableRowPlus, TableHeaderPlus, TableCellPlus } from 'tiptap-table-plus';
import { PaginationPlus } from 'tiptap-pagination-plus';
import { MANUSCRIPT_PAGINATION } from './lib/pagination';
import { db, saveDocument, type ManuscriptDocument } from './db';
import { createDocxBlob } from './lib/docx-export';
import { Bold, Italic, Underline as UnderlineIcon, Heading1, Heading2, List, ListOrdered, Quote, Undo2, Redo2, FilePlus, Download, Upload, Search, Moon, Sun, Focus, Table as TableIcon, ImagePlus, Link as LinkIcon, Printer, PanelLeftClose, PanelLeftOpen } from 'lucide-react';

const starter = '<h1>Untitled document</h1><p>Start writing.</p>';
const TextStyle = Mark.create({
  name: 'textStyle',
  inclusive: false,
  addAttributes() { return {
    fontFamily: { default: null, parseHTML: element => (element as HTMLElement).style.fontFamily || null, renderHTML: attrs => attrs.fontFamily ? { style: `font-family: ${attrs.fontFamily}` } : {} },
    fontSize: { default: null, parseHTML: element => (element as HTMLElement).style.fontSize || null, renderHTML: attrs => attrs.fontSize ? { style: `font-size: ${attrs.fontSize}` } : {} },
  }; },
  parseHTML() { return [{ tag: 'span[style]' }]; },
  renderHTML({ HTMLAttributes }) { return ['span', HTMLAttributes, 0]; },
});
const FONT_FAMILIES = ['Arial', 'Calibri', 'Cambria', 'Georgia', 'Times New Roman', 'Verdana', 'Courier New'];
const FONT_SIZES = ['8pt','9pt','10pt','11pt','12pt','14pt','16pt','18pt','20pt','24pt','28pt','36pt','48pt','72pt'];
const makeId = () => crypto.randomUUID();
const download = (name: string, content: BlobPart, type: string) => {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.style.display = 'none';
  document.body.appendChild(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};
const safeName = (name: string) => (name.trim() || 'Untitled').replace(/[\\/:*?"<>|]+/g, '-').replace(/[. ]+$/g, '').slice(0, 120) || 'Untitled';

export default function App() {
  const [docs, setDocs] = useState<ManuscriptDocument[]>([]);
  const [activeId, setActiveId] = useState('');
  const [title, setTitle] = useState('Untitled document');
  const [saved, setSaved] = useState<'saved' | 'saving' | 'offline' | 'error'>('saved');
  const [dark, setDark] = useState(false);
  const [focus, setFocus] = useState(false);
  const [screen, setScreen] = useState<'library' | 'editor'>('library');
  const [fontFamily, setFontFamily] = useState('Arial');
  const [fontSize, setFontSize] = useState('11pt');
  const [sidebar, setSidebar] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [replace, setReplace] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const saveTimer = useRef<number | undefined>(undefined);
  const activeIdRef = useRef('');
  const titleRef = useRef(title);
  const saveQueue = useRef<Promise<void>>(Promise.resolve());
  const persistRef = useRef<(html: string, nextTitle?: string) => Promise<void>>(async () => {});
  const initializationRef = useRef<Promise<ManuscriptDocument[]> | null>(null);

  const editor = useEditor({
    extensions: [
      StarterKit, Underline, TextStyle, Link.configure({ openOnClick: false, autolink: true }),
      Image.configure({ allowBase64: true }), Placeholder.configure({ placeholder: 'Begin with a thought…' }),
      TablePlus.configure({
        resizable: true,
        resizeHandleStyle: {
          background: '#a1a1a6',
          width: '3px',
          opacity: '0.65',
          borderRadius: '2px',
        },
      }),
      TableRowPlus,
      TableHeaderPlus,
      TableCellPlus,
      PaginationPlus.configure(MANUSCRIPT_PAGINATION),
    ],
    content: starter,
    editorProps: { attributes: { class: 'manuscript-content', spellcheck: 'true', autocorrect: 'on', autocapitalize: 'sentences' } },
    onUpdate: ({ editor: current }) => {
      setSaved('saving');
      window.clearTimeout(saveTimer.current);
      const html = current.getHTML();
      saveTimer.current = window.setTimeout(() => {
        void persistRef.current(html).catch(error => {
          console.error('Manuscript autosave failed:', error);
          setSaved('error');
        });
      }, 450);
    }
  });

  const active = useMemo(() => docs.find(d => d.id === activeId), [docs, activeId]);
  const persist = useCallback(async (html: string, nextTitle = titleRef.current) => {
    const id = activeIdRef.current;
    if (!id) return;
    saveQueue.current = saveQueue.current.catch(() => undefined).then(async () => {
      const now = Date.now();
      const previous = await db.documents.get(id);
      await saveDocument({ id, title: nextTitle, content: html, createdAt: previous?.createdAt ?? now, updatedAt: now });
      if (activeIdRef.current === id) {
        setSaved(navigator.onLine ? 'saved' : 'offline');
        setDocs(await db.documents.orderBy('updatedAt').reverse().toArray());
      }
    });
    await saveQueue.current;
  }, []);
  persistRef.current = persist;

  const flushSave = useCallback(async () => {
    window.clearTimeout(saveTimer.current);
    if (!editor || !activeIdRef.current) return;
    await persist(editor.getHTML(), titleRef.current);
  }, [editor, persist]);

  useEffect(() => {
    if (!editor) return;
    let cancelled = false;
    if (!initializationRef.current) {
      initializationRef.current = (async () => {
        const all = await db.documents.orderBy('updatedAt').reverse().toArray();
        if (all.length) return all;
        const now = Date.now();
        const first = { id: makeId(), title: 'Untitled document', content: starter, createdAt: now, updatedAt: now };
        await saveDocument(first);
        return [first];
      })();
    }
    initializationRef.current.then(all => {
      if (cancelled) return;
      setDocs(all);
    }).catch(error => {
      console.error('Manuscript could not load local documents:', error);
      if (!cancelled) setSaved('error');
    });
    return () => { cancelled = true; };
  }, [editor]);

  useEffect(() => {
    if (!editor || !active || active.id !== activeId) return;
    if (editor.getHTML() !== active.content) editor.commands.setContent(active.content, { emitUpdate: false });
    titleRef.current = active.title;
    setTitle(active.title);
  }, [activeId]);

  useEffect(() => {
    const update = () => setSaved(navigator.onLine ? 'saved' : 'offline');
    const flush = () => { void flushSave().catch(error => { console.error('Final document save failed:', error); setSaved('error'); }); };
    window.addEventListener('online', update);
    window.addEventListener('offline', update);
    window.addEventListener('pagehide', flush);
    const onVisibilityChange = () => { if (document.visibilityState === 'hidden') flush(); };
    document.addEventListener('visibilitychange', onVisibilityChange);
    update();
    return () => {
      window.removeEventListener('online', update);
      window.removeEventListener('offline', update);
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.clearTimeout(saveTimer.current);
    };
  }, [flushSave]);

  const createDocument = async () => {
    await flushSave();
    const now = Date.now();
    const doc = { id: makeId(), title: 'Untitled document', content: starter, createdAt: now, updatedAt: now };
    await saveDocument(doc);
    activeIdRef.current = doc.id;
    titleRef.current = doc.title;
    setScreen('editor');
    setDocs(await db.documents.orderBy('updatedAt').reverse().toArray());
    setActiveId(doc.id);
    setTitle(doc.title);
    editor?.commands.setContent(starter, { emitUpdate: false });
    setSaved(navigator.onLine ? 'saved' : 'offline');
  };
  const openDocument = async (doc: ManuscriptDocument) => {
    if (doc.id === activeIdRef.current) return;
    await flushSave();
    activeIdRef.current = doc.id;
    titleRef.current = doc.title;
    setScreen('editor');
    setActiveId(doc.id);
    setTitle(doc.title);
    editor?.commands.setContent(doc.content, { emitUpdate: false });
    setSaved(navigator.onLine ? 'saved' : 'offline');
  };
  const rename = async (value: string) => {
    titleRef.current = value;
    setTitle(value);
    if (activeIdRef.current) await persist(editor?.getHTML() ?? starter, value);
  };
  const exportHtml = () => download(safeName(title) + '.html', editor?.getHTML() ?? '', 'text/html');
  const exportText = () => download(safeName(title) + '.txt', editor?.getText() ?? '', 'text/plain');
  const exportDocx = async () => {
    try {
      const blob = await createDocxBlob(editor?.getHTML() ?? '<p></p>');
      download(safeName(title) + '.docx', blob, 'application/vnd.openxmlformats-officedocument.wordprocessingml.document');
    } catch (error) { console.error(error); alert('DOCX export could not complete in this browser.'); }
  };
  const importFile = async (file?: File) => {
    if (!file || !editor) return;
    try {
      let html = '';
      if (file.name.toLowerCase().endsWith('.docx')) {
        const mammoth = await import('mammoth');
        const result = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() }); html = result.value;
      } else if (file.name.toLowerCase().endsWith('.html') || file.type === 'text/html') html = await file.text();
      else if (file.name.toLowerCase().endsWith('.txt') || file.type.startsWith('text/')) html = '<p>' + (await file.text()).split(/\r?\n/).map(s => s.replaceAll('&','&amp;').replaceAll('<','&lt;')).join('</p><p>') + '</p>';
      else { alert('Supported imports: DOCX, HTML and TXT. ODT import is not wired up yet.'); return; }
      await flushSave();
      const now = Date.now();
      const doc = { id: makeId(), title: file.name.replace(/\.(docx|html?|txt)$/i, ''), content: html || starter, createdAt: now, updatedAt: now };
      await saveDocument(doc);
      activeIdRef.current = doc.id;
      titleRef.current = doc.title;
      setDocs(await db.documents.orderBy('updatedAt').reverse().toArray());
      setScreen('editor');
      setActiveId(doc.id); setTitle(doc.title);
      editor.commands.setContent(doc.content, { emitUpdate: false });
      setSaved(navigator.onLine ? 'saved' : 'offline');
    } catch (error) { console.error(error); alert('That document could not be imported.'); }
  };
  const findReplace = () => {
    if (!editor || !query) return;
    const text = editor.state.doc.textBetween(0, editor.state.doc.content.size, '\\n', '\\n');
    const index = text.toLocaleLowerCase().indexOf(query.toLocaleLowerCase());
    if (index < 0) { alert('No match found.'); return; }
    const from = index + 1; editor.chain().focus().setTextSelection({ from, to: from + query.length }).run();
  };
  const replaceCurrent = () => {
    if (!editor || !query) return;
    const { from, to } = editor.state.selection;
    if (from !== to) editor.chain().focus().insertContent(replace).run();
  };
  const addImage = () => {
    const url = window.prompt('Image URL'); if (url) editor?.chain().focus().setImage({ src: url }).run();
  };
  const addLink = () => {
    const url = window.prompt('Link URL'); if (url) editor?.chain().focus().setLink({ href: url }).run();
  };
  const applyFontFamily = (value: string) => {
    setFontFamily(value);
    editor?.chain().focus().setMark('textStyle', { fontFamily: value }).run();
  };
  const applyFontSize = (value: string) => {
    setFontSize(value);
    editor?.chain().focus().setMark('textStyle', { fontSize: value }).run();
  };
  const returnToLibrary = async () => { await flushSave(); setScreen('library'); };
  const wordCount = (editor?.getText().match(/\S+/g) ?? []).length;
  const charCount = editor?.getText().length ?? 0;

  if (!editor) return <main className="boot-screen"><span className="brand-mark">N</span><p>Opening Manuscript…</p></main>;
  if (screen === 'library') return <main className={`library-screen ${dark ? 'dark' : ''}`}>
    <header className="library-header">
      <div className="brand"><span className="brand-mark">N</span><span>SKEYEDIER NORTH</span><i>/</i><strong>Manuscript</strong></div>
      <button className="icon-btn" title="Toggle appearance" onClick={() => setDark(!dark)}>{dark ? <Sun size={17}/> : <Moon size={17}/>}</button>
    </header>
    <section className="library-content">
      <div className="library-intro"><p className="eyebrow">YOUR WORKSPACE</p><h1>Good writing starts here.</h1><p>Your documents, ready when you are.</p></div>
      <div className="library-actions"><button className="primary-action" onClick={() => void createDocument()}><FilePlus size={17}/> New document</button><button className="secondary-action" onClick={() => fileRef.current?.click()}><Upload size={16}/> Open a file</button><input ref={fileRef} type="file" hidden accept=".docx,.html,.htm,.txt" onChange={e => void importFile(e.target.files?.[0])}/></div>
      <div className="library-section-head"><h2>Recent documents</h2><span>{docs.length} {docs.length === 1 ? 'document' : 'documents'}</span></div>
      {docs.length ? <div className="library-grid">{docs.map(doc => <button key={doc.id} className="library-doc" onClick={() => void openDocument(doc)}><span className="doc-preview"><span/><span/><span/><span/></span><span className="library-doc-title">{doc.title}</span><span className="library-doc-meta">Edited {new Date(doc.updatedAt).toLocaleDateString()}</span></button>)}</div> : <div className="library-empty"><p>No documents yet.</p><span>Create your first document or open an existing Word file.</span></div>}
      <p className="library-footnote">Stored on this device · Works offline</p>
    </section>
  </main>;
  return <main className={`app ${dark ? 'dark' : ''} ${focus ? 'focus-mode' : ''}`}>
    <header className="topbar editor-topbar">
      <div className="editor-brand"><button className="back-library" onClick={() => void returnToLibrary()} title="Back to documents"><PanelLeftOpen size={16}/><span>Documents</span></button><i>/</i><strong>Manuscript</strong></div>
      <div className="top-actions">
        <span className={`save-state ${saved}`}>{saved === 'saving' ? 'Saving…' : saved === 'offline' ? 'Offline · saved locally' : saved === 'error' ? 'Save failed' : 'Saved'}</span>
        <button className="icon-btn" title="Focus mode" onClick={() => setFocus(!focus)}><Focus size={17}/></button>
        <button className="icon-btn" title="Toggle appearance" onClick={() => setDark(!dark)}>{dark ? <Sun size={17}/> : <Moon size={17}/>}</button>
        <button className="icon-btn" title="Print / PDF" onClick={() => window.print()}><Printer size={17}/></button>
      </div>
    </header>
    <div className="workspace editor-workspace">
      <section className="editor-area">
        <div className="document-bar">
          <input className="document-title" value={title} onChange={e => void rename(e.target.value)} aria-label="Document title"/>
          <div className="document-actions">
            <button className="text-btn" onClick={() => setSearchOpen(!searchOpen)}><Search size={15}/> Find</button>
            <button className="text-btn" onClick={() => fileRef.current?.click()}><Upload size={15}/> Open</button>
            <button className="text-btn" onClick={() => void exportDocx()}><Download size={15}/> DOCX</button>
            <button className="text-btn" onClick={exportText}>TXT</button>
            <button className="text-btn" onClick={exportHtml}>HTML</button>
            <input ref={fileRef} type="file" hidden accept=".docx,.html,.htm,.txt" onChange={e => void importFile(e.target.files?.[0])}/>
          </div>
        </div>
        {searchOpen && <div className="findbar"><input placeholder="Find" value={query} onChange={e => setQuery(e.target.value)}/><input placeholder="Replace with" value={replace} onChange={e => setReplace(e.target.value)}/><button className="text-btn" onClick={findReplace}>Find next</button><button className="text-btn" onClick={replaceCurrent}>Replace selection</button><button className="icon-btn small" onClick={() => setSearchOpen(false)}>×</button></div>}
        <div className="toolbar">
          <select aria-label="Font family" value={fontFamily} onChange={e => applyFontFamily(e.target.value)}>{FONT_FAMILIES.map(font => <option key={font} value={font}>{font}</option>)}</select>
          <select aria-label="Font size" value={fontSize} onChange={e => applyFontSize(e.target.value)}>{FONT_SIZES.map(size => <option key={size} value={size}>{size}</option>)}</select>
          <span className="tool-separator"/>
          <button onClick={() => editor.chain().focus().toggleBold().run()} className={editor.isActive('bold') ? 'selected' : ''} title="Bold"><Bold size={17}/></button>
          <button onClick={() => editor.chain().focus().toggleItalic().run()} className={editor.isActive('italic') ? 'selected' : ''} title="Italic"><Italic size={17}/></button>
          <button onClick={() => editor.chain().focus().toggleUnderline().run()} className={editor.isActive('underline') ? 'selected' : ''} title="Underline"><UnderlineIcon size={17}/></button>
          <span className="tool-separator"/>
          <button onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} className={editor.isActive('heading',{level:1}) ? 'selected' : ''} title="Heading 1"><Heading1 size={17}/></button>
          <button onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} className={editor.isActive('heading',{level:2}) ? 'selected' : ''} title="Heading 2"><Heading2 size={17}/></button>
          <button onClick={() => editor.chain().focus().toggleBulletList().run()} title="Bulleted list"><List size={17}/></button>
          <button onClick={() => editor.chain().focus().toggleOrderedList().run()} title="Numbered list"><ListOrdered size={17}/></button>
          <button onClick={() => editor.chain().focus().toggleBlockquote().run()} title="Quote"><Quote size={17}/></button>
          <span className="tool-separator"/>
          <button onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()} title="Undo"><Undo2 size={17}/></button>
          <button onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()} title="Redo"><Redo2 size={17}/></button>
          <span className="tool-separator"/>
          <button onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()} title="Insert table"><TableIcon size={17}/></button>
          <button onClick={addImage} title="Insert image"><ImagePlus size={17}/></button>
          <button onClick={addLink} title="Insert link"><LinkIcon size={17}/></button>
        </div>
        <div className="page-scroll"><article className="paper"><EditorContent editor={editor}/></article></div>
        <footer className="statusbar"><span>{wordCount} words · {charCount} characters</span><span>English (United States)</span><span>A4 · 100%</span></footer>
      </section>
    </div>
  </main>;
}
