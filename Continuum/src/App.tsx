import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import Table from '@tiptap/extension-table';
import TableRow from '@tiptap/extension-table/row';
import TableHeader from '@tiptap/extension-table/header';
import TableCell from '@tiptap/extension-table/cell';
import { db, saveDocument, type ManuscriptDocument } from './db';
import { Bold, Italic, Underline as UnderlineIcon, Heading1, Heading2, List, ListOrdered, Quote, Undo2, Redo2, FilePlus, Download, Upload, Search, Moon, Sun, Focus, Table as TableIcon, ImagePlus, Link as LinkIcon, Printer, PanelLeftClose, PanelLeftOpen } from 'lucide-react';

const starter = '<h1>Untitled document</h1><p>Start writing.</p>';
const makeId = () => crypto.randomUUID();
const download = (name: string, content: BlobPart, type: string) => {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a'); a.href = url; a.download = name; a.click(); URL.revokeObjectURL(url);
};
const safeName = (name: string) => (name.trim() || 'Untitled').replace(/[\\/:*?"<>|]+/g, '-');

export default function App() {
  const [docs, setDocs] = useState<ManuscriptDocument[]>([]);
  const [activeId, setActiveId] = useState('');
  const [title, setTitle] = useState('Untitled document');
  const [saved, setSaved] = useState<'saved' | 'saving' | 'offline'>('saved');
  const [dark, setDark] = useState(false);
  const [focus, setFocus] = useState(false);
  const [sidebar, setSidebar] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [replace, setReplace] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);
  const saveTimer = useRef<number | undefined>(undefined);

  const editor = useEditor({
    extensions: [
      StarterKit, Underline, Link.configure({ openOnClick: false, autolink: true }),
      Image.configure({ allowBase64: true }), Placeholder.configure({ placeholder: 'Begin with a thought…' }),
      Table.configure({ resizable: true }), TableRow, TableHeader, TableCell
    ],
    content: starter,
    editorProps: { attributes: { class: 'manuscript-content', spellcheck: 'true', autocorrect: 'on', autocapitalize: 'sentences' } },
    onUpdate: ({ editor: current }) => {
      setSaved('saving');
      window.clearTimeout(saveTimer.current);
      saveTimer.current = window.setTimeout(() => persist(current.getHTML()), 450);
    }
  });

  const active = useMemo(() => docs.find(d => d.id === activeId), [docs, activeId]);
  const persist = useCallback(async (html: string, nextTitle = title) => {
    if (!activeId) return;
    const now = Date.now();
    const previous = await db.documents.get(activeId);
    await saveDocument({ id: activeId, title: nextTitle, content: html, createdAt: previous?.createdAt ?? now, updatedAt: now });
    setSaved('saved');
    setDocs(await db.documents.orderBy('updatedAt').reverse().toArray());
  }, [activeId, title]);

  useEffect(() => {
    db.documents.orderBy('updatedAt').reverse().toArray().then(async all => {
      if (all.length) { setDocs(all); setActiveId(all[0].id); setTitle(all[0].title); editor?.commands.setContent(all[0].content); }
      else {
        const first = { id: makeId(), title: 'Untitled document', content: starter, createdAt: Date.now(), updatedAt: Date.now() };
        await saveDocument(first); setDocs([first]); setActiveId(first.id); setTitle(first.title);
      }
    });
  }, [editor]);

  useEffect(() => {
    if (!editor || !active) return;
    if (active.id !== activeId) return;
    if (editor.getHTML() !== active.content) editor.commands.setContent(active.content);
    setTitle(active.title);
  }, [activeId]);

  useEffect(() => {
    const update = () => setSaved(navigator.onLine ? 'saved' : 'offline');
    window.addEventListener('online', update); window.addEventListener('offline', update);
    update(); return () => { window.removeEventListener('online', update); window.removeEventListener('offline', update); };
  }, []);

  const createDocument = async () => {
    if (editor && activeId) await persist(editor.getHTML());
    const doc = { id: makeId(), title: 'Untitled document', content: starter, createdAt: Date.now(), updatedAt: Date.now() };
    await saveDocument(doc); setDocs(await db.documents.orderBy('updatedAt').reverse().toArray());
    setActiveId(doc.id); setTitle(doc.title); editor?.commands.setContent(starter);
  };
  const openDocument = (doc: ManuscriptDocument) => {
    if (editor && activeId) void persist(editor.getHTML());
    setActiveId(doc.id); setTitle(doc.title); editor?.commands.setContent(doc.content);
  };
  const rename = async (value: string) => { setTitle(value); if (activeId) await persist(editor?.getHTML() ?? starter, value); };
  const exportHtml = () => download(safeName(title) + '.html', editor?.getHTML() ?? '', 'text/html');
  const exportText = () => download(safeName(title) + '.txt', editor?.getText() ?? '', 'text/plain');
  const exportDocx = async () => {
    try {
      const htmlToDocx = (await import('html-to-docx')).default;
      const blob = await htmlToDocx(editor?.getHTML() ?? '<p></p>', undefined, { table: { row: { cantSplit: true } }, footer: true, pageNumber: true });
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
      else if (file.name.toLowerCase().endsWith('.txt') || file.type.startsWith('text/')) html = '<p>' + (await file.text()).split(/\\r?\\n/).map(s => s.replaceAll('&','&amp;').replaceAll('<','&lt;')).join('</p><p>') + '</p>';
      else { alert('Supported imports: DOCX, HTML and TXT. ODT import is not wired up yet.'); return; }
      const doc = { id: makeId(), title: file.name.replace(/\\.(docx|html?|txt)$/i, ''), content: html || starter, createdAt: Date.now(), updatedAt: Date.now() };
      await saveDocument(doc); setDocs(await db.documents.orderBy('updatedAt').reverse().toArray()); setActiveId(doc.id); setTitle(doc.title); editor.commands.setContent(doc.content);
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
  const wordCount = editor?.storage.characterCount?.words?.() ?? (editor?.getText().trim().split(/\\s+/).filter(Boolean).length ?? 0);
  const charCount = editor?.getText().length ?? 0;

  if (!editor) return null;
  return <main className={`app ${dark ? 'dark' : ''} ${focus ? 'focus-mode' : ''}`}>
    <header className="topbar">
      <div className="brand"><span className="brand-mark">C</span><span>CONTINUUM</span><i>/</i><strong>Manuscript</strong></div>
      <div className="top-actions">
        <span className={`save-state ${saved}`}>{saved === 'saving' ? 'Saving…' : saved === 'offline' ? 'Offline · saved locally' : 'Saved'}</span>
        <button className="icon-btn" title="Focus mode" onClick={() => setFocus(!focus)}><Focus size={17}/></button>
        <button className="icon-btn" title="Toggle appearance" onClick={() => setDark(!dark)}>{dark ? <Sun size={17}/> : <Moon size={17}/>}</button>
        <button className="icon-btn" title="Print / PDF" onClick={() => window.print()}><Printer size={17}/></button>
      </div>
    </header>
    <div className="workspace">
      {sidebar && <aside className="sidebar">
        <div className="sidebar-heading"><span>DOCUMENTS</span><button className="icon-btn small" onClick={createDocument} title="New document"><FilePlus size={16}/></button></div>
        <div className="doc-list">{docs.map(doc => <button key={doc.id} className={`doc-item ${doc.id === activeId ? 'active' : ''}`} onClick={() => openDocument(doc)}><span className="doc-dot"/><span>{doc.title}</span></button>)}</div>
        <div className="sidebar-bottom"><span>Stored on this device</span><span>LOCAL FIRST</span></div>
      </aside>}
      <section className="editor-area">
        <div className="document-bar">
          <button className="icon-btn small" title="Toggle documents" onClick={() => setSidebar(!sidebar)}>{sidebar ? <PanelLeftClose size={16}/> : <PanelLeftOpen size={16}/>}</button>
          <input className="document-title" value={title} onChange={e => void rename(e.target.value)} aria-label="Document title"/>
          <div className="document-actions">
            <button className="text-btn" onClick={() => setSearchOpen(!searchOpen)}><Search size={15}/> Find</button>
            <button className="text-btn" onClick={() => fileRef.current?.click()}><Upload size={15}/> Open</button>
            <button className="text-btn" onClick={() => exportDocx()}><Download size={15}/> DOCX</button>
            <button className="text-btn" onClick={exportText}>TXT</button>
            <button className="text-btn" onClick={exportHtml}>HTML</button>
            <input ref={fileRef} type="file" hidden accept=".docx,.html,.htm,.txt" onChange={e => void importFile(e.target.files?.[0])}/>
          </div>
        </div>
        {searchOpen && <div className="findbar"><input placeholder="Find" value={query} onChange={e => setQuery(e.target.value)}/><input placeholder="Replace with" value={replace} onChange={e => setReplace(e.target.value)}/><button className="text-btn" onClick={findReplace}>Find next</button><button className="text-btn" onClick={replaceCurrent}>Replace selection</button><button className="icon-btn small" onClick={() => setSearchOpen(false)}>×</button></div>}
        <div className="toolbar">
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
        <div className="page-scroll">
          <article className="paper"><EditorContent editor={editor}/></article>
        </div>
        <footer className="statusbar"><span>{wordCount} words · {charCount} characters</span><span>English (United States)</span><span>A4 · 100%</span></footer>
      </section>
    </div>
  </main>;
}
