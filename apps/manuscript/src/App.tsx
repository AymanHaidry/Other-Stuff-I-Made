import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Extension, Mark, Node, mergeAttributes } from '@tiptap/core';
import Highlight from '@tiptap/extension-highlight';
import TextAlign from '@tiptap/extension-text-align';
import Subscript from '@tiptap/extension-subscript';
import Superscript from '@tiptap/extension-superscript';
import { useEditor, EditorContent } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import Underline from '@tiptap/extension-underline';
import Link from '@tiptap/extension-link';
import Image from '@tiptap/extension-image';
import Placeholder from '@tiptap/extension-placeholder';
import { TablePlus, TableRowPlus, TableHeaderPlus, TableCellPlus } from 'tiptap-table-plus';
import { PaginationPlus } from 'tiptap-pagination-plus';
import { MANUSCRIPT_PAGINATION } from './lib/pagination';
import { db, saveDocument, DEFAULT_PAGE_LAYOUT, normalizePageLayout, type ManuscriptDocument, type PageLayout } from './db';
import { createDocxBlob } from './lib/docx-export';
import { LOCAL_THESAURUS } from './lib/local-thesaurus';
import { Bold, Italic, Underline as UnderlineIcon, Heading1, Heading2, List, ListOrdered, Quote, Undo2, Redo2, FilePlus, Download, Upload, Search, Moon, Sun, Focus, Table as TableIcon, ImagePlus, Link as LinkIcon, Printer, PanelLeftOpen, AlignLeft, AlignCenter, AlignRight, AlignJustify, Highlighter, Smile, HelpCircle, ChevronLeft, ChevronRight, Plus, Minus, Trash2, Superscript as SuperscriptIcon, Subscript as SubscriptIcon, Palette, Settings2, X, Check, SpellCheck, BookA } from 'lucide-react';

const starter = '<h1>Untitled document</h1><p>Start writing.</p>';
const escapeInline = (value: string) => value.replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]!));
const FONT_FAMILIES = ['Arial','Helvetica Neue','Avenir Next','Menlo','Monaco','Optima','Baskerville','Futura','Didot','Arial Narrow','Arial Black','Aptos','Aptos Display','Calibri','Calibri Light','Cambria','Candara','Century Gothic','Comic Sans MS','Consolas','Constantia','Corbel','Courier New','Franklin Gothic Medium','Garamond','Georgia','Impact','Lucida Console','Lucida Sans Unicode','Palatino Linotype','Segoe UI','Segoe UI Light','Segoe UI Semibold','Tahoma','Times New Roman','Trebuchet MS','Verdana','Book Antiqua','Bookman Old Style','Goudy Old Style','Rockwell','Symbol','Webdings','Wingdings','system-ui','serif','sans-serif','monospace'];
const RichTextStyle = Mark.create({
 name:'textStyle',
 inclusive:false,
 addAttributes(){return {
  fontFamily:{default:null,parseHTML:(element:HTMLElement)=>element.style.fontFamily||null},
  fontSize:{default:null,parseHTML:(element:HTMLElement)=>element.style.fontSize||null},
  color:{default:null,parseHTML:(element:HTMLElement)=>element.style.color||null},
  backgroundColor:{default:null,parseHTML:(element:HTMLElement)=>element.style.backgroundColor||null}
 };},
 parseHTML(){return [{tag:'span[style]'}];},
 renderHTML({mark,HTMLAttributes}){
  const a=mark.attrs as {fontFamily?:string|null;fontSize?:string|null;color?:string|null;backgroundColor?:string|null};
  const styles=[a.fontFamily?'font-family:'+a.fontFamily:'',a.fontSize?'font-size:'+a.fontSize:'',a.color?'color:'+a.color:'',a.backgroundColor?'background-color:'+a.backgroundColor:''].filter(Boolean).join(';');
  return ['span',{...HTMLAttributes,style:styles},0];
 }
});
const FONT_SIZES = ['8pt','9pt','10pt','10.5pt','11pt','12pt','13pt','14pt','16pt','18pt','20pt','22pt','24pt','26pt','28pt','32pt','36pt','48pt','60pt','72pt'];
const EMOJIS = ['😀','😃','😄','😁','😅','😂','🙂','😉','😊','😍','🤔','😎','🥳','😭','👍','👎','👏','🙏','💡','🔥','⭐','✨','❤️','💙','🎉','📌','📎','✍️','📚','📝','✅','❌','⚡','🌍','🚀','☕','🌱','🎯'];
const TUTORIAL_STEPS = [
 {target:'library-new',title:'Start with a document',body:'Create a blank document or open an existing DOCX, HTML or TXT file. Your library stays on this device.'},
 {target:'editor-tabs',title:'Work across documents',body:'Keep several documents open in tabs. Switch between them without returning to the library; close a tab when you are finished.'},
 {target:'editor-font',title:'Set your typography',body:'Choose a typeface, text style and size. Fonts depend on what is installed on your device.'},
 {target:'editor-format',title:'Write and format',body:'Use headings, emphasis, lists, alignment, undo and redo. The toolbar can scroll horizontally on smaller screens.'},
 {target:'editor-insert',title:'Add content',body:'Insert tables, images, links and emoji. Select an image or table to reveal its contextual settings.'},
 {target:'editor-zoom',title:'Choose your view',body:'Adjust page zoom while writing. On a phone, the editor switches to a touch-first, fluid-width layout.'},
 {target:'editor-save',title:'Your work is saved locally',body:'Autosave writes to this device. Export or back up important work; local storage is not cloud backup.'}
];
const SectionBreak = Node.create({
  name: 'sectionBreak',
  group: 'block',
  atom: true,
  selectable: true,
  addAttributes() { return { kind: { default: 'next-page', parseHTML: (element: HTMLElement) => element.getAttribute('data-manuscript-section-break') || 'next-page' } }; },
  parseHTML() { return [{ tag: 'div[data-manuscript-section-break]' }]; },
  renderHTML({ HTMLAttributes }) {
    return ['div', mergeAttributes(HTMLAttributes, { 'data-manuscript-section-break': HTMLAttributes.kind || 'next-page', class: 'manuscript-section-break', 'aria-label': 'Section break' })];
  },
});
const ColumnLayout = Node.create({
  name: 'columnLayout',
  group: 'block',
  content: 'block+',
  defining: true,
  isolating: true,
  addAttributes() { return { columns: { default: 2, parseHTML: (element: HTMLElement) => Number(element.getAttribute('data-manuscript-columns') || 2), renderHTML: attrs => ({ 'data-manuscript-columns': attrs.columns }) } }; },
  parseHTML() { return [{ tag: 'section[data-manuscript-columns]' }]; },
  renderHTML({ HTMLAttributes }) {
    const columns = Math.min(3, Math.max(2, Number(HTMLAttributes['data-manuscript-columns']) || 2));
    return ['section', mergeAttributes(HTMLAttributes, { class: 'manuscript-columns', style: `column-count:${columns};` }), 0];
  },
});
const ColumnBreak = Node.create({
  name: 'columnBreak',
  group: 'block',
  atom: true,
  selectable: true,
  parseHTML() { return [{ tag: 'div[data-manuscript-column-break]' }]; },
  renderHTML({ HTMLAttributes }) { return ['div', mergeAttributes(HTMLAttributes, { 'data-manuscript-column-break': 'true', class: 'manuscript-column-break', 'aria-label': 'Column break' })]; },
});
const LineHeight = Extension.create({
 name:'lineHeight',
 addGlobalAttributes(){return [{types:['paragraph','heading'],attributes:{lineHeight:{default:null,parseHTML:element=>(element as HTMLElement).style.lineHeight||null,renderHTML:attributes=>attributes.lineHeight?{style:`line-height: ${attributes.lineHeight}`}:{}}}}];}
});
const ConfigurableTable = TablePlus.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      tableStyle: { default: 'grid', parseHTML: element => (element as HTMLElement).getAttribute('data-table-style') || 'grid', renderHTML: attrs => ({ 'data-table-style': attrs.tableStyle }) },
      tableWidth: { default: '100%', parseHTML: element => (element as HTMLElement).style.width || '100%', renderHTML: attrs => ({ style: `width:${attrs.tableWidth};max-width:100%` }) },
    };
  },
});
const makeId = () => crypto.randomUUID();
const download = (name: string, content: BlobPart, type: string) => {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name; a.style.display = 'none';
  document.body.appendChild(a); a.click(); a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};
const safeName = (name: string) => (name.trim() || 'Untitled').replace(/[\\/:*?"<>|]+/g, '-').replace(/[. ]+$/g, '').slice(0, 120) || 'Untitled';
const readableTextColor = (hex: string) => { const value = hex.replace('#', ''); if (!/^[0-9a-f]{6}$/i.test(value)) return '#202124'; const channels = [0, 2, 4].map(index => parseInt(value.slice(index, index + 2), 16) / 255).map(channel => channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4); const luminance = 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2]; return luminance > 0.48 ? '#202124' : '#f7f7f7'; };

export default function App() {
  const [docs, setDocs] = useState<ManuscriptDocument[]>([]);
  const [activeId, setActiveId] = useState('');
  const [title, setTitle] = useState('Untitled document');
  const [saved, setSaved] = useState<'saved' | 'saving' | 'offline' | 'error'>('saved');
  const [dark, setDark] = useState(false);
  const [focus, setFocus] = useState(false);
  const [screen, setScreen] = useState<'library' | 'editor'>('library');
  const [openTabIds, setOpenTabIds] = useState<string[]>(() => {
    try { const stored = JSON.parse(sessionStorage.getItem('manuscript-open-tabs') || '[]'); return Array.isArray(stored) ? stored.filter((id): id is string => typeof id === 'string') : []; }
    catch { return []; }
  });
  const [zoom, setZoom] = useState(100);
  const [pendingCloseId, setPendingCloseId] = useState<string | null>(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState<string | null>(null);
  const [noticeMessage, setNoticeMessage] = useState<string | null>(null);
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [linkValue, setLinkValue] = useState('https://');
  const [fontFamily, setFontFamily] = useState('Arial');
  const [fontSize, setFontSize] = useState('11pt');
  const [docFilter, setDocFilter] = useState('');
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [tutorialStep, setTutorialStep] = useState<number | null>(null);
  const [tableDialogOpen, setTableDialogOpen] = useState(false);
  const [tableRows, setTableRows] = useState(3);
  const [tableCols, setTableCols] = useState(3);
  const [tableHeader, setTableHeader] = useState(true);
  const [tableStyle, setTableStyle] = useState('grid');
  const [tableWidth, setTableWidth] = useState('100%');
  const [imageDialogOpen, setImageDialogOpen] = useState(false);
  const [imageWidth, setImageWidth] = useState('70%');
  const [imageAlignment, setImageAlignment] = useState('center');
  const [imageAlt, setImageAlt] = useState('');
  const [watermarkOpen, setWatermarkOpen] = useState(false);
  const [pageDesignOpen, setPageDesignOpen] = useState(false);
  const [pageColor, setPageColor] = useState('#ffffff');
  const pageColorRef = useRef('#ffffff');
  const [pageSetupOpen, setPageSetupOpen] = useState(false);
  const [pageLayout, setPageLayout] = useState<PageLayout>(DEFAULT_PAGE_LAYOUT);
  const [pageLayoutDraft, setPageLayoutDraft] = useState<PageLayout>(DEFAULT_PAGE_LAYOUT);
  const [spellcheckEnabled, setSpellcheckEnabled] = useState(true);
  const [thesaurusOpen, setThesaurusOpen] = useState(false);
  const [thesaurusWord, setThesaurusWord] = useState('');
  const [thesaurusResults, setThesaurusResults] = useState<string[]>([]);
  const [thesaurusLoading, setThesaurusLoading] = useState(false);
  const [thesaurusError, setThesaurusError] = useState('');
  const thesaurusSelectionRef = useRef<{from:number;to:number} | null>(null);
  const pageLayoutRef = useRef<PageLayout>(DEFAULT_PAGE_LAYOUT);
  const pageNumberFrameRef = useRef<number | null>(null);
  const pageNumberApplyingRef = useRef(false);
  const [watermarkText, setWatermarkText] = useState(() => localStorage.getItem('manuscript-watermark-text') || '');
  const [watermarkOpacity, setWatermarkOpacity] = useState(() => Number(localStorage.getItem('manuscript-watermark-opacity') || '0.12'));
  const [watermarkColor, setWatermarkColor] = useState(() => localStorage.getItem('manuscript-watermark-color') || '#9a9a9a');
  const [watermarkSize, setWatermarkSize] = useState(() => Number(localStorage.getItem('manuscript-watermark-size') || '42'));
  const [watermarkAngle, setWatermarkAngle] = useState(() => Number(localStorage.getItem('manuscript-watermark-angle') || '-32'));
  const [contextMenu, setContextMenu] = useState<{x:number;y:number;type:'image'|'table'|'text'} | null>(null);
  const imageSelectionRef = useRef<{from:number;to:number} | null>(null);
  const imageRef = useRef<HTMLInputElement>(null);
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
      StarterKit, Underline, RichTextStyle, Highlight.configure({ multicolor: true }), TextAlign.configure({ types: ['heading','paragraph'] }), Subscript, Superscript, LineHeight, SectionBreak, ColumnLayout, ColumnBreak,
      Link.configure({ openOnClick: false, autolink: true }),
      Image.extend({
        addAttributes() {
          return {
            ...this.parent?.(),
            width: { default: '70%', parseHTML: element => (element as HTMLElement).style.width || '70%', renderHTML: attrs => ({ style: `width:${attrs.width};max-width:100%` }) },
            alignment: { default: 'center', parseHTML: element => (element as HTMLElement).getAttribute('data-alignment') || 'center', renderHTML: attrs => ({ 'data-alignment': attrs.alignment }) },
          };
        },
      }).configure({ allowBase64: true }), Placeholder.configure({ placeholder: 'Begin with a thought…' }),
      ConfigurableTable.configure({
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

  useEffect(() => { if (editor) editor.view.dom.setAttribute('spellcheck', String(spellcheckEnabled)); }, [editor, spellcheckEnabled]);
  useEffect(() => {
    try { sessionStorage.setItem('manuscript-open-tabs', JSON.stringify(openTabIds)); } catch { /* storage may be unavailable */ }
  }, [openTabIds]);
  useEffect(() => {
    const warnBeforeExit = (event: BeforeUnloadEvent) => {
      if (saved === 'saving') { event.preventDefault(); event.returnValue = ''; }
    };
    window.addEventListener('beforeunload', warnBeforeExit);
    return () => window.removeEventListener('beforeunload', warnBeforeExit);
  }, [saved]);

  const active = useMemo(() => docs.find(d => d.id === activeId), [docs, activeId]);
  const visibleDocs = useMemo(() => docs.filter(d => d.title.toLocaleLowerCase().includes(docFilter.toLocaleLowerCase())), [docs, docFilter]);
  useEffect(() => {
    if (tutorialStep === null) return;
    const target = document.querySelector<HTMLElement>(`[data-tour="${TUTORIAL_STEPS[tutorialStep]?.target}"]`);
    target?.scrollIntoView({ behavior:'smooth', block:'center', inline:'center' });
    target?.classList.add('tour-highlight');
    return () => target?.classList.remove('tour-highlight');
  }, [tutorialStep, screen]);
  const persist = useCallback(async (html: string, nextTitle = titleRef.current, nextPageColor = pageColorRef.current, nextPageLayout = pageLayoutRef.current) => {
    const id = activeIdRef.current;
    if (!id) return;
    saveQueue.current = saveQueue.current.catch(() => undefined).then(async () => {
      const now = Date.now();
      const previous = await db.documents.get(id);
      await saveDocument({ id, title: nextTitle, content: html, pageColor: nextPageColor, pageLayout: nextPageLayout, createdAt: previous?.createdAt ?? now, updatedAt: now });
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
    await persist(editor.getHTML(), titleRef.current, pageColorRef.current, pageLayoutRef.current);
  }, [editor, persist]);

  const applyPageLayout = useCallback((layout: PageLayout) => {
    if (!editor) return;
    const mmToPx = (mm: number) => Math.round(mm * 96 / 25.4);
    const baseWidth = layout.size === 'A4' ? 210 : layout.size === 'Letter' || layout.size === 'Legal' ? 215.9 : layout.customWidthMm;
    const baseHeight = layout.size === 'A4' ? 297 : layout.size === 'Letter' ? 279.4 : layout.size === 'Legal' ? 355.6 : layout.customHeightMm;
    const widthMm = layout.orientation === 'Landscape' ? baseHeight : baseWidth;
    const heightMm = layout.orientation === 'Landscape' ? baseWidth : baseHeight;
    const margins = { top:mmToPx(layout.marginsMm.top), right:mmToPx(layout.marginsMm.right), bottom:mmToPx(layout.marginsMm.bottom), left:mmToPx(layout.marginsMm.left) };
    editor.chain().updatePageWidth(mmToPx(widthMm)).updatePageHeight(mmToPx(heightMm)).updateMargins(margins).run();
    // PaginationPlus stores runtime settings but its commands do not dispatch a
    // ProseMirror transaction. Without this transaction its decoration plugin
    // never rebuilds the pages using the new dimensions and margins.
    editor.view.dispatch(editor.state.tr.setMeta('manuscript-pagination-refresh', 'page-layout'));
  }, [editor]);

  const applyPageNumberSettings = useCallback((layout: PageLayout) => {
    if (!editor) return;
    const pageRoot = editor.view.dom.querySelector('[data-rm-pagination]');
    const count = Math.max(1, pageRoot?.children.length ?? 1);
    const pageText = layout.pageNumberFormat === 'number' ? '{page}' : layout.pageNumberFormat === 'total' ? `Page {page} of ${count}` : 'Page {page}';
    const colour = layout.headerFooterColor || '#777777';
    const makeSlots = (position: PageLayout['pageNumberPosition'], includeNumber = true) => {
      const centered = position.endsWith('center');
      const alignment = centered ? 'display:block;width:100%;text-align:center;' : '';
      const headerBase = layout.headerText ? `<span style="color:${colour}!important">${escapeInline(layout.headerText)}</span>` : '';
      const footerBase = layout.footerText ? `<span style="color:${colour}!important">${escapeInline(layout.footerText)}</span>` : '';
      const value = includeNumber ? `<span style="${alignment}color:${colour}!important">${pageText}</span>` : '';
      const isHeader = position.startsWith('header');
      const left = position.endsWith('left') || centered ? (isHeader ? headerBase : footerBase) + (value ? ' ' + value : '') : (isHeader ? headerBase : footerBase);
      const right = position.endsWith('right') ? value : '';
      return { headerLeft: isHeader ? left : headerBase, headerRight: isHeader ? right : '', footerLeft: isHeader ? footerBase : left, footerRight: isHeader ? '' : right };
    };
    const mirror: Record<PageLayout['pageNumberPosition'], PageLayout['pageNumberPosition']> = {
      'header-left':'header-right','header-center':'header-center','header-right':'header-left',
      'footer-left':'footer-right','footer-center':'footer-center','footer-right':'footer-left',
    };
    const defaults = makeSlots(layout.pageNumberPosition);
    const chain = editor.chain() as any;
    chain.updateHeaderContent(defaults.headerLeft, defaults.headerRight);
    chain.updateFooterContent(defaults.footerLeft, defaults.footerRight);
    for (let page = 1; page <= count; page += 1) {
      const position = layout.alternatePageNumbers && page % 2 === 0 ? mirror[layout.pageNumberPosition] : layout.pageNumberPosition;
      const slots = makeSlots(position, !(page === 1 && !layout.showFirstPageNumber));
      chain.updateHeaderContent(slots.headerLeft, slots.headerRight, page);
      chain.updateFooterContent(slots.footerLeft, slots.footerRight, page);
    }
    chain.run();
    // Force PaginationPlus to consume its mutated storage and rebuild decorations.
    editor.view.dispatch(editor.state.tr.setMeta('manuscript-pagination-refresh', 'header-footer'));
  }, [editor]);

  useEffect(() => {
    if (!editor) return;
    const refreshPageNumbers = () => {
      if (pageNumberApplyingRef.current) return;
      if (pageNumberFrameRef.current !== null) window.cancelAnimationFrame(pageNumberFrameRef.current);
      pageNumberFrameRef.current = window.requestAnimationFrame(() => {
        pageNumberFrameRef.current = null;
        pageNumberApplyingRef.current = true;
        try { applyPageNumberSettings(pageLayoutRef.current); }
        finally { pageNumberApplyingRef.current = false; }
      });
    };
    editor.on('update', refreshPageNumbers);
    refreshPageNumbers();
    return () => {
      editor.off('update', refreshPageNumbers);
      if (pageNumberFrameRef.current !== null) window.cancelAnimationFrame(pageNumberFrameRef.current);
    };
  }, [editor, applyPageNumberSettings]);

  const printDocument = () => {
    const baseWidth = pageLayout.size === 'A4' ? 210 : pageLayout.size === 'Letter' || pageLayout.size === 'Legal' ? 215.9 : pageLayout.customWidthMm;
    const baseHeight = pageLayout.size === 'A4' ? 297 : pageLayout.size === 'Letter' ? 279.4 : pageLayout.size === 'Legal' ? 355.6 : pageLayout.customHeightMm;
    const widthMm = pageLayout.orientation === 'Landscape' ? baseHeight : baseWidth;
    const heightMm = pageLayout.orientation === 'Landscape' ? baseWidth : baseHeight;
    const { top, right, bottom, left } = pageLayout.marginsMm;
    const style = document.createElement('style');
    style.dataset.manuscriptPrintLayout = 'true';
    style.textContent = `@media print {
      @page { size: ${widthMm}mm ${heightMm}mm; margin: 0; }
      .rm-with-pagination { width:100%!important; max-width:none!important; margin:0!important; }
      .rm-with-pagination #pages > .rm-page-break > .page { width:100%!important; max-width:none!important; height:${heightMm}mm!important; min-height:${heightMm}mm!important; box-sizing:border-box!important; box-shadow:none!important; margin:0!important; border:var(--page-border,0)!important; background:var(--page-color,#fff)!important; break-after:page; page-break-after:always; }
      .rm-with-pagination .rm-page:last-child { break-after:auto; page-break-after:auto; }
      .rm-with-pagination .rm-page-header,.rm-with-pagination .rm-page-footer,.rm-with-pagination .rm-page-header *,.rm-with-pagination .rm-page-footer * { color:${pageLayout.headerFooterColor || '#777777'}!important; opacity:1!important; }
      .rm-with-pagination .rm-page { -webkit-print-color-adjust:exact; print-color-adjust:exact; }
    }`;
    document.head.appendChild(style);
    const cleanup = () => style.remove();
    window.addEventListener('afterprint', cleanup, { once:true });
    window.print();
    window.setTimeout(cleanup, 60_000);
  };

  const savePageLayout = async (next: PageLayout) => {
    setSaved('saving');
    pageLayoutRef.current = next;
    setPageLayout(next);
    applyPageLayout(next);
    window.requestAnimationFrame(() => applyPageNumberSettings(next));
    setPageSetupOpen(false);
    try {
      await persist(editor?.getHTML() ?? starter, titleRef.current, pageColorRef.current, next);
    } catch (error) {
      setSaved('error');
      throw error;
    }
  };

  const openPageSetup = () => {
    setPageLayoutDraft(pageLayout);
    setPageSetupOpen(true);
  };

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
    pageColorRef.current = active.pageColor || '#ffffff';
    setPageColor(pageColorRef.current);
    pageLayoutRef.current = normalizePageLayout(active.pageLayout);
    setPageLayout(pageLayoutRef.current);
    applyPageLayout(pageLayoutRef.current);
    window.requestAnimationFrame(() => applyPageNumberSettings(pageLayoutRef.current));
  }, [activeId, applyPageLayout, applyPageNumberSettings]);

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
    const doc = { id: makeId(), title: 'Untitled document', content: starter, pageColor: '#ffffff', pageLayout: DEFAULT_PAGE_LAYOUT, createdAt: now, updatedAt: now };
    await saveDocument(doc);
    activeIdRef.current = doc.id;
    titleRef.current = doc.title;
    pageColorRef.current = doc.pageColor || '#ffffff';
    setPageColor(pageColorRef.current);
    pageLayoutRef.current = DEFAULT_PAGE_LAYOUT;
    setPageLayout(DEFAULT_PAGE_LAYOUT);
    applyPageLayout(DEFAULT_PAGE_LAYOUT);
    setScreen('editor');
    setDocs(await db.documents.orderBy('updatedAt').reverse().toArray());
    setActiveId(doc.id);
    setOpenTabIds(ids => ids.includes(doc.id) ? ids : [...ids, doc.id]);
    setTitle(doc.title);
    editor?.commands.setContent(starter, { emitUpdate: false });
    setSaved(navigator.onLine ? 'saved' : 'offline');
  };
  const openDocument = async (doc: ManuscriptDocument) => {
    setOpenTabIds(ids => ids.includes(doc.id) ? ids : [...ids, doc.id]);
    if (doc.id === activeIdRef.current && screen === 'editor') return;
    await flushSave();
    activeIdRef.current = doc.id;
    titleRef.current = doc.title;
    pageColorRef.current = doc.pageColor || '#ffffff';
    setPageColor(pageColorRef.current);
    pageLayoutRef.current = normalizePageLayout(doc.pageLayout);
    setPageLayout(pageLayoutRef.current);
    applyPageLayout(pageLayoutRef.current);
    setScreen('editor');
    setActiveId(doc.id);
    setTitle(doc.title);
    editor?.commands.setContent(doc.content, { emitUpdate: false });
    setSaved(navigator.onLine ? 'saved' : 'offline');
  };
  const resolveCloseTab = async (discard: boolean) => {
    const id = pendingCloseId;
    if (!id) return;
    const wasActive = id === activeIdRef.current;
    if (wasActive) {
      if (discard) {
        window.clearTimeout(saveTimer.current);
        const persisted = await db.documents.get(id);
        if (persisted) editor?.commands.setContent(persisted.content, { emitUpdate: false });
        setSaved(navigator.onLine ? 'saved' : 'offline');
      } else await flushSave();
    }
    const remaining = openTabIds.filter(tabId => tabId !== id);
    setOpenTabIds(remaining);
    setPendingCloseId(null);
    if (wasActive) {
      const next = docs.find(doc => remaining.includes(doc.id));
      if (next) await openDocument(next);
      else { activeIdRef.current = ''; setActiveId(''); setScreen('library'); }
    }
  };
  const closeDocumentTab = async (id: string) => {
    if (id === activeIdRef.current && (saved === 'saving' || saved === 'error')) {
      setPendingCloseId(id);
      return;
    }
    if (id === activeIdRef.current) await flushSave();
    const remaining = openTabIds.filter(tabId => tabId !== id);
    setOpenTabIds(remaining);
    if (id !== activeIdRef.current) return;
    const next = docs.find(doc => remaining.includes(doc.id));
    if (next) await openDocument(next);
    else { activeIdRef.current = ''; setActiveId(''); setScreen('library'); }
  };
  const deleteDocument = async (id: string) => {
    const wasActive = id === activeIdRef.current;
    if (wasActive) await flushSave();
    const remaining = openTabIds.filter(tabId => tabId !== id);
    if (wasActive) { activeIdRef.current = ''; setActiveId(''); }
    await db.documents.delete(id);
    setOpenTabIds(remaining);
    setDocs(await db.documents.orderBy('updatedAt').reverse().toArray());
    setDeleteConfirmId(null);
    if (wasActive) {
      const next = docs.find(doc => remaining.includes(doc.id) && doc.id !== id);
      if (next) await openDocument(next);
      else setScreen('library');
    }
  };
  const switchDocumentTab = async (id: string) => {
    const doc = docs.find(item => item.id === id);
    if (doc) await openDocument(doc);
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
    } catch (error) { console.error(error); setNoticeMessage('DOCX export could not complete in this browser.'); }
  };
  const importFile = async (file?: File) => {
    if (!file || !editor) return;
    try {
      let html = '';
      if (file.name.toLowerCase().endsWith('.docx')) {
        const mammoth = await import('mammoth');
        const result = await mammoth.convertToHtml({ arrayBuffer: await file.arrayBuffer() }); html = result.value; if (result.messages.length) console.info('DOCX import notes:', result.messages);
      } else if (file.name.toLowerCase().endsWith('.html') || file.type === 'text/html') html = await file.text();
      else if (file.name.toLowerCase().endsWith('.txt') || file.type.startsWith('text/')) html = '<p>' + (await file.text()).split(/\r?\n/).map(s => s.replaceAll('&','&amp;').replaceAll('<','&lt;')).join('</p><p>') + '</p>';
      else { setNoticeMessage('Supported imports: DOCX, HTML and TXT. ODT import is not available yet.'); return; }
      await flushSave();
      const now = Date.now();
      const doc = { id: makeId(), title: file.name.replace(/\.(docx|html?|txt)$/i, ''), content: html || starter, pageColor: '#ffffff', pageLayout: DEFAULT_PAGE_LAYOUT, createdAt: now, updatedAt: now };
      await saveDocument(doc);
      activeIdRef.current = doc.id;
      titleRef.current = doc.title;
      pageColorRef.current = doc.pageColor;
      setPageColor(doc.pageColor);
      pageLayoutRef.current = DEFAULT_PAGE_LAYOUT;
      setPageLayout(DEFAULT_PAGE_LAYOUT);
      applyPageLayout(DEFAULT_PAGE_LAYOUT);
      setDocs(await db.documents.orderBy('updatedAt').reverse().toArray());
      setScreen('editor');
      setActiveId(doc.id); setOpenTabIds(ids => ids.includes(doc.id) ? ids : [...ids, doc.id]); setTitle(doc.title);
      editor.commands.setContent(doc.content, { emitUpdate: false });
      setSaved(navigator.onLine ? 'saved' : 'offline');
    } catch (error) { console.error(error); setNoticeMessage('That document could not be imported.'); }
  };
  const findReplace = () => {
    if (!editor || !query) return;
    const needle = query.toLocaleLowerCase();
    const matches: Array<{from:number;to:number}> = [];
    editor.state.doc.descendants((node, pos) => {
      if (matches.length || !node.isText || !node.text) return;
      const index = node.text.toLocaleLowerCase().indexOf(needle);
      if (index >= 0) matches.push({ from: pos + index, to: pos + index + query.length });
    });
    if (!matches.length) { setNoticeMessage('No match found.'); return; }
    editor.chain().focus().setTextSelection(matches[0]).run();
  };
  const replaceAll = () => {
    if (!editor || !query) return;
    const matches: Array<{from:number;to:number}> = [];
    const needle = query.toLocaleLowerCase();
    editor.state.doc.descendants((node,pos) => {
      if (!node.isText || !node.text) return;
      let offset = 0;
      const haystack = node.text.toLocaleLowerCase();
      while (true) {
        const index = haystack.indexOf(needle, offset);
        if (index < 0) break;
        matches.push({from:pos+index,to:pos+index+query.length});
        offset = index + query.length;
      }
    });
    if (!matches.length) { setNoticeMessage('No matches found.'); return; }
    const chain = editor.chain().focus();
    matches.reverse().forEach(match => chain.insertContentAt(match, replace));
    chain.run();
  };
  const replaceCurrent = () => {
    if (!editor || !query) return;
    const { from, to } = editor.state.selection;
    if (from !== to) editor.chain().focus().insertContent(replace).run();
  };
  const addImage = () => {
    if (!editor) return;
    const selection = editor.state.selection;
    imageSelectionRef.current = { from: selection.from, to: selection.to };
    imageRef.current?.click();
  };
  const insertImageFile = async (file?: File) => {
    if (!file || !editor) return;
    if (!['image/png','image/jpeg','image/webp','image/gif'].includes(file.type)) { setNoticeMessage('Choose a PNG, JPEG, WebP or GIF image.'); return; }
    if (file.size > 12 * 1024 * 1024) { setNoticeMessage('Please choose an image smaller than 12 MB.'); return; }
    try {
      let imageBlob: Blob = file;
      if (file.type !== 'image/gif') {
        const bitmap = await createImageBitmap(file);
        const scale = Math.min(1, 2200 / Math.max(bitmap.width, bitmap.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(bitmap.width * scale));
        canvas.height = Math.max(1, Math.round(bitmap.height * scale));
        const context = canvas.getContext('2d');
        if (!context) throw new Error('Image canvas is unavailable');
        context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        bitmap.close();
        imageBlob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('Image compression failed')), file.type === 'image/png' ? 'image/png' : file.type === 'image/webp' ? 'image/webp' : 'image/jpeg', .88));
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result !== 'string') return;
        const saved = imageSelectionRef.current;
        if (saved) editor.chain().focus().setTextSelection(saved).setImage({ src: reader.result as string, alt: file.name, width: '70%', alignment: 'center' } as never).run();
        else editor.chain().focus().setImage({ src: reader.result as string, alt: file.name, width: '70%', alignment: 'center' } as never).run();
        const insertedAt = saved?.from ?? Math.max(0, editor.state.selection.from - 1);
        try { editor.commands.setNodeSelection(insertedAt); } catch { /* keep the inserted image and open its settings */ }
        imageSelectionRef.current = null;
        setImageAlt(file.name);
        setImageWidth('70%');
        setImageAlignment('center');
        setImageDialogOpen(true);
      };
      reader.onerror = () => setNoticeMessage('The image could not be read.');
      reader.readAsDataURL(imageBlob);
    } catch (error) {
      console.error('Image insertion failed:', error);
      setNoticeMessage('This image could not be prepared. Try a PNG, JPEG or WebP file.');
    }
  };
  const insertTable = () => { setTableRows(3); setTableCols(3); setTableHeader(true); setTableStyle('grid'); setTableWidth('100%'); setTableDialogOpen(true); };
  const confirmInsertTable = () => {
    if (editor?.isActive('table')) {
      editor.chain().focus().updateAttributes('table', { tableStyle, tableWidth }).run();
    } else {
      editor?.chain().focus().insertTable({ rows: Math.max(1, Math.min(30, tableRows)), cols: Math.max(1, Math.min(12, tableCols)), withHeaderRow: tableHeader }).run();
      window.setTimeout(() => editor?.chain().focus().updateAttributes('table', { tableStyle, tableWidth }).run(), 0);
    }
    setTableDialogOpen(false);
  };
  const configureCurrentTable = () => {
    if (!editor?.isActive('table')) return;
    const attrs = editor.getAttributes('table');
    setTableStyle(attrs.tableStyle || 'grid');
    setTableWidth(attrs.tableWidth || '100%');
    setTableDialogOpen(true);
  };
  const configureCurrentImage = () => {
    if (!editor?.isActive('image')) return;
    const attrs = editor.getAttributes('image');
    setImageWidth(attrs.width || '70%');
    setImageAlignment(attrs.alignment || 'center');
    setImageAlt(attrs.alt || '');
    setImageDialogOpen(true);
  };
  const applyImageSettings = () => {
    editor?.chain().focus().updateAttributes('image', { width: imageWidth, alignment: imageAlignment, alt: imageAlt }).run();
    setImageDialogOpen(false);
  };
  const changePageColor = (value: string) => {
    pageColorRef.current = value;
    setPageColor(value);
    if (activeIdRef.current && editor) void persist(editor.getHTML(), titleRef.current, value).catch(error => { console.error('Page colour save failed:', error); setSaved('error'); });
  };
  const saveWatermark = () => {
    localStorage.setItem('manuscript-watermark-text', watermarkText);
    localStorage.setItem('manuscript-watermark-opacity', String(watermarkOpacity));
    localStorage.setItem('manuscript-watermark-color', watermarkColor);
    localStorage.setItem('manuscript-watermark-size', String(watermarkSize));
    localStorage.setItem('manuscript-watermark-angle', String(watermarkAngle));
    setWatermarkOpen(false);
  };
  const openContextMenu = (event: React.MouseEvent<HTMLDivElement>) => {
    const target = event.target as HTMLElement;
    const image = target.closest('img');
    const table = target.closest('table');
    const textBlock = target.closest('p,h1,h2,h3,h4,li,blockquote');
    if (!image && !table && !textBlock) return;
    event.preventDefault();
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = Math.min(event.clientX - bounds.left, bounds.width - 230);
    const y = Math.min(event.clientY - bounds.top, bounds.height - 180);
    const pos = editor.view.posAtCoords({ left: event.clientX, top: event.clientY });
    if (pos) {
      if (image) editor.commands.setNodeSelection(pos.pos);
      else if (table) editor.commands.setTextSelection(pos.pos);
      else {
        const $pos = editor.state.doc.resolve(pos.pos);
        const text = $pos.parent.textContent;
        const offset = $pos.parentOffset;
        let start = offset;
        let end = offset;
        while (start > 0 && /\\S/.test(text[start - 1])) start--;
        while (end < text.length && /\\S/.test(text[end])) end++;
        if (end > start) editor.commands.setTextSelection({ from: $pos.start() + start, to: $pos.start() + end });
        else editor.commands.setTextSelection(pos.pos);
      }
    }
    setContextMenu({ x: Math.max(8,x), y: Math.max(8,y), type: image ? 'image' : table ? 'table' : 'text' });
  };
  const insertEmoji = (emoji: string) => { editor?.chain().focus().insertContent(emoji).run(); setEmojiOpen(false); };
  const lookupThesaurus = async () => {
    if (!editor) return;
    const { from, to } = editor.state.selection;
    const word = editor.state.doc.textBetween(from, to, ' ').trim();
    if (!/^[A-Za-z][A-Za-z'-]*$/.test(word)) { setNoticeMessage('Select one word in the document first.'); return; }
    thesaurusSelectionRef.current = { from, to };
    setThesaurusWord(word);
    setThesaurusResults([]);
    setThesaurusError('');
    setThesaurusLoading(true);
    setThesaurusOpen(true);
    try {
      const results = [...(LOCAL_THESAURUS[word.toLocaleLowerCase()] || [])];
      setThesaurusResults(results);
      if (!results.length) setThesaurusError('No local suggestions are available for this word yet. The offline thesaurus is a curated starter vocabulary.');
    } finally { setThesaurusLoading(false); }
  };
  const replaceWithSynonym = (word: string) => {
    const selection = thesaurusSelectionRef.current;
    if (!editor || !selection) return;
    editor.chain().focus().insertContentAt(selection, word).run();
    thesaurusSelectionRef.current = null;
    setThesaurusOpen(false);
  };
  const setLink = () => {
    const previous = editor?.getAttributes('link').href as string | undefined;
    setLinkValue(previous || 'https://');
    setLinkDialogOpen(true);
  };
  const applyLink = () => {
    const url = linkValue.trim();
    if (!url) editor?.chain().focus().unsetLink().run();
    else {
      const normalized = /^(https?:|mailto:|tel:)/i.test(url) ? url : `https://${url}`;
      editor?.chain().focus().setLink({ href: normalized, target: '_blank', rel: 'noopener noreferrer' }).run();
    }
    setLinkDialogOpen(false);
  };
  const applyLineHeight = (value: string) => editor?.chain().focus().updateAttributes('paragraph', { lineHeight: value }).run();
  const insertSectionBreak = () => editor?.chain().focus().insertContent({ type: 'sectionBreak', attrs: { kind: 'next-page' } }).run();
  const insertColumnBreak = () => editor?.chain().focus().insertContent({ type: 'columnBreak' }).run();
  const toggleColumns = (columns: number) => {
    if (!editor) return;
    const chain = editor.chain().focus();
    if (editor.isActive('columnLayout')) chain.lift('columnLayout').run();
    else chain.wrapIn('columnLayout', { columns }).run();
  };
  const addLink = setLink;
  const applyFontFamily = (value: string) => {
    setFontFamily(value);
    editor?.chain().focus().setMark('textStyle', { fontFamily: value }).run();
  };
  const applyFontSize = (value: string) => {
    setFontSize(value);
    editor?.chain().focus().setMark('textStyle', { fontSize: value }).run();
  };
  const returnToLibrary = async () => {
    await flushSave();
    // Editor-only overlays must never survive navigation into the document library.
    setTableDialogOpen(false);
    setImageDialogOpen(false);
    setWatermarkOpen(false);
    setPageDesignOpen(false);
    setContextMenu(null);
    setEmojiOpen(false);
    setTutorialStep(null);
    imageSelectionRef.current = null;
    setScreen('library');
  };
  const wordCount = (editor?.getText().match(/\S+/g) ?? []).length;
  const basePageWidthMm = pageLayout.size === 'A4' ? 210 : pageLayout.size === 'Letter' || pageLayout.size === 'Legal' ? 215.9 : pageLayout.customWidthMm;
  const basePageHeightMm = pageLayout.size === 'A4' ? 297 : pageLayout.size === 'Letter' ? 279.4 : pageLayout.size === 'Legal' ? 355.6 : pageLayout.customHeightMm;
  const pageWidthPx = Math.round((pageLayout.orientation === 'Landscape' ? basePageHeightMm : basePageWidthMm) * 96 / 25.4);
  const charCount = editor?.getText().length ?? 0;

  if (!editor) return <main className="boot-screen"><span className="brand-mark">N</span><p>Opening Manuscript…</p></main>;
  if (screen === 'library') return <main className={`library-screen ${dark ? 'dark' : ''}`}>
    <header className="library-header">
      <div className="brand"><span className="brand-mark">N</span><span>SKEYEDIER NORTH</span><i>/</i><strong>Manuscript</strong></div>
      <button className="icon-btn" title="Toggle appearance" onClick={() => setDark(!dark)}>{dark ? <Sun size={17}/> : <Moon size={17}/>}</button>
    </header>
    <section className="library-content">
      <div className="library-intro"><p className="eyebrow">YOUR WORKSPACE</p><h1>Good writing starts here.</h1><p>Your documents, ready when you are.</p></div>
      <div className="library-actions"><button data-tour="library-new" className="primary-action" onClick={() => void createDocument()}><FilePlus size={17}/> New document</button><button className="secondary-action" onClick={() => fileRef.current?.click()}><Upload size={16}/> Open a file</button><input ref={fileRef} type="file" hidden accept=".docx,.html,.htm,.txt" onChange={e => void importFile(e.target.files?.[0])}/></div>
      <div className="library-section-head"><h2>Recent documents</h2><span>{docs.length} {docs.length === 1 ? 'document' : 'documents'}</span></div>
      <div className="library-search"><Search size={15}/><input aria-label="Search documents" placeholder="Search your documents" value={docFilter} onChange={e => setDocFilter(e.target.value)}/></div>
      {visibleDocs.length ? <div className="library-grid">{visibleDocs.map(doc => <div key={doc.id} className="library-doc-wrap"><button className="library-doc" onClick={() => void openDocument(doc)}><span className="doc-preview"><span/><span/><span/><span/></span><span className="library-doc-title">{doc.title}</span><span className="library-doc-meta">Edited {new Date(doc.updatedAt).toLocaleDateString()}</span></button><button className="library-doc-delete" type="button" onClick={() => setDeleteConfirmId(doc.id)} aria-label={`Delete ${doc.title}`} title="Delete document"><Trash2 size={15}/></button></div>)}</div> : <div className="library-empty"><p>No documents yet.</p><span>Create your first document or open an existing Word file.</span></div>}
      <div className="library-help"><button className="text-btn" onClick={() => setTutorialStep(0)}><HelpCircle size={15}/> Take the quick tour</button><p className="library-footnote">Stored on this device · Works offline</p></div>
    </section>
    {deleteConfirmId && <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setDeleteConfirmId(null);}}><section className="settings-dialog confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="delete-document-title"><header><div><p className="eyebrow">MANUSCRIPT · LIBRARY</p><h2 id="delete-document-title">Delete this document?</h2></div><button className="icon-btn" onClick={()=>setDeleteConfirmId(null)} aria-label="Close"><X size={17}/></button></header><p className="settings-note">“{docs.find(doc=>doc.id===deleteConfirmId)?.title || 'This document'}” will be permanently removed from this device. This cannot be undone.</p><footer><button className="secondary-action" onClick={()=>setDeleteConfirmId(null)}>Cancel</button><button className="primary-action danger-action" onClick={()=>void deleteDocument(deleteConfirmId)}><Trash2 size={15}/> Delete permanently</button></footer></section></div>}
     {tutorialStep !== null && <div className="tutorial-backdrop"><section className="tutorial-card" role="dialog" aria-modal="true" aria-labelledby="tutorial-title"><p className="eyebrow">MANUSCRIPT · QUICK TOUR · {tutorialStep+1}/{TUTORIAL_STEPS.length}</p><h2 id="tutorial-title">{TUTORIAL_STEPS[tutorialStep].title}</h2><p>{TUTORIAL_STEPS[tutorialStep].body}</p><div className="tutorial-actions"><button className="text-btn" onClick={() => setTutorialStep(null)}>Exit tour</button><span/><button className="secondary-action" disabled={tutorialStep===0} onClick={() => setTutorialStep(tutorialStep-1)}><ChevronLeft size={15}/> Back</button><button className="primary-action" onClick={() => {if(tutorialStep===0){void createDocument();setTutorialStep(1);}else if(tutorialStep===TUTORIAL_STEPS.length-1){setTutorialStep(null);}else{setTutorialStep(tutorialStep+1);}}}>{tutorialStep===TUTORIAL_STEPS.length-1?'Finish':'Next'} <ChevronRight size={15}/></button></div></section></div>}
  </main>;
  return <main className={`app ${dark ? 'dark' : ''} ${focus ? 'focus-mode' : ''}`}>
    <header className="topbar editor-topbar">
      <div className="editor-brand"><button className="back-library" onClick={() => void returnToLibrary()} title="Back to documents"><PanelLeftOpen size={16}/><span>Documents</span></button><i>/</i><strong>Manuscript</strong></div>
      <div className="top-actions">
        <span data-tour="editor-save" className={`save-state ${saved}`}>{saved === 'saving' ? 'Saving…' : saved === 'offline' ? 'Offline · saved locally' : saved === 'error' ? 'Save failed' : 'Saved'}</span>
        <button className="icon-btn" title="Quick tour" onClick={() => {void returnToLibrary().then(() => setTutorialStep(0));}}><HelpCircle size={17}/></button><button className="icon-btn" title="Focus mode" onClick={() => setFocus(!focus)}><Focus size={17}/></button>
        <button className="icon-btn" title="Toggle appearance" onClick={() => setDark(!dark)}>{dark ? <Sun size={17}/> : <Moon size={17}/>}</button>
        <button className="icon-btn" title="Print / PDF" onClick={printDocument}><Printer size={17}/></button>
      </div>
    </header>
    <div className="workspace editor-workspace">
      <section className="editor-area">
        <div className="document-bar">
          <input className="document-title" value={title} onChange={e => void rename(e.target.value)} aria-label="Document title"/>
          <div className="document-actions">
            <button className="text-btn" onClick={() => setSearchOpen(!searchOpen)}><Search size={15}/> Find</button>
            <button className="text-btn" onClick={() => fileRef.current?.click()}><Upload size={15}/> Open</button>
            <button className="text-btn" onClick={openPageSetup}><Settings2 size={15}/> Page setup</button><button className="text-btn" onClick={() => setPageDesignOpen(true)}><Palette size={15}/> Page design</button><button className="text-btn" onClick={() => setWatermarkOpen(true)}><Settings2 size={15}/> Watermark</button>
            <button className="text-btn" onClick={() => void exportDocx()}><Download size={15}/> DOCX</button>
            <button className="text-btn" onClick={exportText}>TXT</button>
            <button className="text-btn" onClick={exportHtml}>HTML</button>
            <input ref={fileRef} type="file" hidden accept=".docx,.html,.htm,.txt" onChange={e => void importFile(e.target.files?.[0])}/>
          </div>
        </div>
        <nav className="document-tabs" data-tour="editor-tabs" aria-label="Open documents">
          {openTabIds.map(id => {
            const doc = docs.find(item => item.id === id);
            if (!doc) return null;
            return <div key={id} className={id === activeId ? 'document-tab active' : 'document-tab'}>
              <button type="button" className="document-tab-select" onClick={() => void switchDocumentTab(id)} title={doc.title}>{doc.title}</button>
              <button type="button" className="document-tab-close" onClick={() => void closeDocumentTab(id)} aria-label={`Close ${doc.title}`} title="Close tab"><X size={13}/></button>
            </div>;
          })}
          <button type="button" className="document-tab-new" onClick={() => void createDocument()} aria-label="New document" title="New document"><Plus size={15}/></button>
        </nav>
        {searchOpen && <div className="modal-backdrop find-modal-backdrop" onMouseDown={e => {if(e.target===e.currentTarget)setSearchOpen(false);}}><section className="settings-dialog find-dialog" role="dialog" aria-modal="true" aria-labelledby="find-dialog-title"><header><div><p className="eyebrow">MANUSCRIPT · EDIT</p><h2 id="find-dialog-title">Find and replace</h2></div><button className="icon-btn" onClick={() => setSearchOpen(false)} aria-label="Close"><X size={17}/></button></header><label className="settings-field">Find<input autoFocus placeholder="Search in this document" value={query} onChange={e => setQuery(e.target.value)}/></label><label className="settings-field">Replace with<input placeholder="Replacement text" value={replace} onChange={e => setReplace(e.target.value)}/></label><footer><button className="text-btn" onClick={() => setSearchOpen(false)}>Close</button><button className="secondary-action" onClick={findReplace}>Find next</button><button className="secondary-action" onClick={replaceCurrent}>Replace</button><button className="primary-action" onClick={replaceAll}>Replace all</button></footer></section></div>}
        <div className="toolbar" role="toolbar" aria-label="Formatting tools">
          <select data-tour="editor-font" data-ribbon="home" aria-label="Font family" value={fontFamily} onChange={e => applyFontFamily(e.target.value)}>{FONT_FAMILIES.map(font => <option key={font} value={font}>{font}</option>)}</select>
          <select data-ribbon="home" aria-label="Text style" defaultValue="paragraph" onChange={e => {const v=e.target.value;if(v==='paragraph')editor.chain().focus().setParagraph().run();else editor.chain().focus().setHeading({level:Number(v) as 1|2|3}).run();}}><option value="paragraph">Normal</option><option value="1">Title / H1</option><option value="2">Heading 2</option><option value="3">Heading 3</option></select>
          <select data-ribbon="home" aria-label="Font size" value={fontSize} onChange={e => applyFontSize(e.target.value)}>{FONT_SIZES.map(size => <option key={size} value={size}>{size}</option>)}</select>
          <span data-ribbon="home" className="tool-separator"/>
          <button data-tour="editor-format" onClick={() => editor.chain().focus().toggleBold().run()} className={editor.isActive('bold') ? 'selected' : ''} data-ribbon="home" title="Bold"><Bold size={17}/></button>
          <button onClick={() => editor.chain().focus().toggleItalic().run()} className={editor.isActive('italic') ? 'selected' : ''} data-ribbon="home" title="Italic"><Italic size={17}/></button>
          <button onClick={() => editor.chain().focus().toggleUnderline().run()} className={editor.isActive('underline') ? 'selected' : ''} data-ribbon="home" title="Underline"><UnderlineIcon size={17}/></button>
          <span data-ribbon="home" className="tool-separator"/>
          <button onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} className={editor.isActive('heading',{level:1}) ? 'selected' : ''} data-ribbon="home" title="Heading 1"><Heading1 size={17}/></button>
          <button onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} className={editor.isActive('heading',{level:2}) ? 'selected' : ''} data-ribbon="home" title="Heading 2"><Heading2 size={17}/></button>
          <button onClick={() => editor.chain().focus().toggleBulletList().run()} data-ribbon="home" title="Bulleted list"><List size={17}/></button>
          <button onClick={() => editor.chain().focus().toggleOrderedList().run()} data-ribbon="home" title="Numbered list"><ListOrdered size={17}/></button>
          <button onClick={() => editor.chain().focus().toggleBlockquote().run()} data-ribbon="home" title="Quote"><Quote size={17}/></button>
          <span data-ribbon="home" className="tool-separator"/>
          <button onClick={() => editor.chain().focus().undo().run()} disabled={!editor.can().undo()} data-ribbon="home" title="Undo"><Undo2 size={17}/></button>
          <button onClick={() => editor.chain().focus().redo().run()} disabled={!editor.can().redo()} data-ribbon="home" title="Redo"><Redo2 size={17}/></button>
          <button onClick={() => {const next=!spellcheckEnabled;setSpellcheckEnabled(next);editor.view.dom.setAttribute('spellcheck',String(next));}} className={spellcheckEnabled?'selected':''} data-ribbon="home" title={spellcheckEnabled?'Spellcheck on':'Spellcheck off'} aria-label="Toggle spellcheck"><SpellCheck size={17}/></button>
          <button onClick={() => void lookupThesaurus()} data-ribbon="home" title="Thesaurus"><BookA size={17}/></button>
          <span data-ribbon="insert" className="tool-separator"/>
          <button data-tour="editor-insert" onClick={insertTable} data-ribbon="insert" title="Insert table"><TableIcon size={17}/></button>
          {editor.isActive('table') && <button onClick={configureCurrentTable} data-ribbon="insert" title="Table settings"><Settings2 size={16}/></button>}
          {editor.isActive('image') && <button onClick={configureCurrentImage} data-ribbon="insert" title="Image settings"><Settings2 size={16}/></button>}
          <button onClick={addImage} data-ribbon="insert" title="Insert image"><ImagePlus size={17}/></button><input ref={imageRef} type="file" accept="image/png,image/jpeg,image/webp,image/gif" hidden onChange={e => { void insertImageFile(e.target.files?.[0]); e.currentTarget.value=''; }}/>
          <button onClick={addLink} data-ribbon="insert" title="Insert / edit hyperlink"><LinkIcon size={17}/></button><button onClick={() => setEmojiOpen(!emojiOpen)} data-ribbon="insert" title="Insert emoji"><Smile size={17}/></button>
          <span data-ribbon="layout" className="tool-separator"/>
          <button data-ribbon="layout" onClick={insertSectionBreak} title="Insert section break" aria-label="Insert section break"><FilePlus size={16}/></button>
          <button data-ribbon="layout" onClick={() => toggleColumns(2)} title="Wrap selection in two columns" aria-label="Two columns">2 col</button>
          <button data-ribbon="layout" onClick={() => toggleColumns(3)} title="Wrap selection in three columns" aria-label="Three columns">3 col</button>
          <button data-ribbon="layout" onClick={insertColumnBreak} title="Insert column break" aria-label="Insert column break">↵</button>
          <span data-ribbon="layout" className="tool-separator"/>
          <button onClick={() => editor.chain().focus().setTextAlign('left').run()} data-ribbon="layout" title="Align left"><AlignLeft size={16}/></button><button onClick={() => editor.chain().focus().setTextAlign('center').run()} data-ribbon="layout" title="Align center"><AlignCenter size={16}/></button><button onClick={() => editor.chain().focus().setTextAlign('right').run()} data-ribbon="layout" title="Align right"><AlignRight size={16}/></button><button onClick={() => editor.chain().focus().setTextAlign('justify').run()} data-ribbon="layout" title="Justify"><AlignJustify size={16}/></button>
          <button onClick={() => editor.chain().focus().toggleSubscript().run()} data-ribbon="layout" title="Subscript"><SubscriptIcon size={16}/></button><button onClick={() => editor.chain().focus().toggleSuperscript().run()} data-ribbon="layout" title="Superscript"><SuperscriptIcon size={16}/></button><button onClick={() => editor.chain().focus().toggleHighlight().run()} data-ribbon="layout" title="Highlight"><Highlighter size={16}/></button>
          <label className="color-control" data-ribbon="layout" title="Text colour"><Palette size={15}/><input aria-label="Text colour" type="color" defaultValue="#202124" onChange={e => editor.chain().focus().setMark('textStyle', { color: e.target.value }).run()}/></label>
          <select data-ribbon="layout" aria-label="Line spacing" defaultValue="1.5" onChange={e => applyLineHeight(e.target.value)}><option value="1">1.0</option><option value="1.15">1.15</option><option value="1.5">1.5</option><option value="2">2.0</option></select>
        </div>
        {emojiOpen && <div className="emoji-popover" role="group" aria-label="Emoji picker">{EMOJIS.map(emoji => <button key={emoji} onClick={() => insertEmoji(emoji)}>{emoji}</button>)}</div>}
        <div className="page-scroll" onContextMenu={openContextMenu} onClick={() => contextMenu && setContextMenu(null)}
          style={{'--editor-zoom': zoom / 100, '--page-color': pageColor, '--page-text-color': readableTextColor(pageColor), '--watermark-text': watermarkText ? `"${watermarkText.replace(/\\/g,'\\\\').replace(/"/g,'\\"')}"` : 'none','--watermark-opacity': watermarkOpacity,'--watermark-color':watermarkColor,'--watermark-size':`${watermarkSize}px`,'--watermark-angle':`${watermarkAngle}deg`,'--page-border':pageLayout.border?`1px solid ${pageLayout.borderColor}`:'0','--page-width':`${pageWidthPx}px`,'--header-footer-color':pageLayout.headerFooterColor || '#777777'} as React.CSSProperties}>
          <article className="paper"><EditorContent editor={editor}/></article>
          {contextMenu && <div className="element-context-menu" style={{left:contextMenu.x,top:contextMenu.y}} onClick={event => event.stopPropagation()}>
            {contextMenu.type === 'image' ? <>
              <button onClick={() => {configureCurrentImage();setContextMenu(null);}}><Settings2 size={14}/> Image settings</button>
              <button onClick={() => {editor.chain().focus().deleteSelection().run();setContextMenu(null);}}><Trash2 size={14}/> Remove image</button>
            </> : contextMenu.type === 'table' ? <>
              <button onClick={() => {configureCurrentTable();setContextMenu(null);}}><Settings2 size={14}/> Table settings</button>
              <button onClick={() => {editor.chain().focus().addRowAfter().run();setContextMenu(null);}}><Plus size={14}/> Insert row below</button>
              <button onClick={() => {editor.chain().focus().addColumnAfter().run();setContextMenu(null);}}><Plus size={14}/> Insert column right</button>
              <button onClick={() => {editor.chain().focus().deleteTable().run();setContextMenu(null);}}><Trash2 size={14}/> Delete table</button>
            </> : <>
              <button onClick={() => {editor.chain().focus().toggleBold().run();setContextMenu(null);}}><Bold size={14}/> Bold</button>
              <button onClick={() => {editor.chain().focus().toggleItalic().run();setContextMenu(null);}}><Italic size={14}/> Italic</button>
              <button onClick={() => {editor.chain().focus().toggleUnderline().run();setContextMenu(null);}}><UnderlineIcon size={14}/> Underline</button>
              <button onClick={() => {setContextMenu(null);setLink();}}><LinkIcon size={14}/> Add / edit link</button>
            </>}
          </div>}
        </div>
        <footer className="statusbar"><span>{wordCount} words · {charCount} characters</span><span className="status-language">English (United States)</span><span className="zoom-controls" data-tour="editor-zoom"><button type="button" onClick={() => setZoom(v => Math.max(50, v - 10))} aria-label="Zoom out" title="Zoom out"><Minus size={13}/></button><button type="button" onClick={() => setZoom(100)} title="Reset zoom">{zoom}%</button><button type="button" onClick={() => setZoom(v => Math.min(200, v + 10))} aria-label="Zoom in" title="Zoom in"><Plus size={13}/></button><span>{pageLayout.size} · {pageLayout.orientation}</span></span></footer>
      </section>
    </div>
    {noticeMessage && <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setNoticeMessage(null);}}><section className="settings-dialog confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="notice-title"><header><div><p className="eyebrow">MANUSCRIPT</p><h2 id="notice-title">A quick note</h2></div><button className="icon-btn" onClick={()=>setNoticeMessage(null)} aria-label="Close"><X size={17}/></button></header><p className="settings-note">{noticeMessage}</p><footer><button className="primary-action" onClick={()=>setNoticeMessage(null)}><Check size={15}/> OK</button></footer></section></div>}
     {linkDialogOpen && <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setLinkDialogOpen(false);}}><section className="settings-dialog confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="link-dialog-title"><header><div><p className="eyebrow">MANUSCRIPT · INSERT</p><h2 id="link-dialog-title">Add a link</h2></div><button className="icon-btn" onClick={()=>setLinkDialogOpen(false)} aria-label="Close"><X size={17}/></button></header><label className="settings-field">Web address<input autoFocus value={linkValue} onChange={e=>setLinkValue(e.target.value)} onKeyDown={e=>{if(e.key==='Enter')applyLink();if(e.key==='Escape')setLinkDialogOpen(false);}} placeholder="https://example.com"/></label><footer><button className="text-btn" onClick={()=>{editor?.chain().focus().unsetLink().run();setLinkDialogOpen(false);}}>Remove link</button><button className="secondary-action" onClick={()=>setLinkDialogOpen(false)}>Cancel</button><button className="primary-action" onClick={applyLink}><Check size={15}/> Apply link</button></footer></section></div>}
     {pendingCloseId && <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setPendingCloseId(null);}}><section className="settings-dialog confirm-dialog" role="dialog" aria-modal="true" aria-labelledby="close-document-title"><header><div><p className="eyebrow">MANUSCRIPT · DOCUMENT</p><h2 id="close-document-title">Save changes before closing?</h2></div><button className="icon-btn" onClick={()=>setPendingCloseId(null)} aria-label="Keep document open"><X size={17}/></button></header><p className="settings-note">This document has changes that have not finished saving. Save them to this device before closing, or discard the pending edits.</p><footer><button className="text-btn" onClick={()=>setPendingCloseId(null)}>Keep editing</button><button className="secondary-action" onClick={()=>void resolveCloseTab(true)}>Discard changes</button><button className="primary-action" onClick={()=>void resolveCloseTab(false)}><Check size={15}/> Save and close</button></footer></section></div>}
     {thesaurusOpen && <div className="modal-backdrop" onMouseDown={e=>{if(e.target===e.currentTarget)setThesaurusOpen(false);}}><section className="settings-dialog thesaurus-dialog" role="dialog" aria-modal="true" aria-labelledby="thesaurus-title"><header><div><p className="eyebrow">MANUSCRIPT · WRITING</p><h2 id="thesaurus-title">Thesaurus</h2></div><button className="icon-btn" onClick={()=>setThesaurusOpen(false)} aria-label="Close"><X size={17}/></button></header><p className="settings-note">Offline suggestions for <strong>{thesaurusWord}</strong>. Your selected text stays on this device.</p>{thesaurusLoading ? <p className="settings-note">Finding alternatives…</p> : thesaurusError ? <p className="settings-note">{thesaurusError}</p> : <div className="thesaurus-results">{thesaurusResults.map(word=><button key={word} className="secondary-action" onClick={()=>replaceWithSynonym(word)}>{word}</button>)}</div>}<footer><button className="secondary-action" onClick={()=>setThesaurusOpen(false)}>Close</button></footer></section></div>}
    {tableDialogOpen && <div className="modal-backdrop" onMouseDown={e => {if(e.target===e.currentTarget)setTableDialogOpen(false);}}><section className="settings-dialog" role="dialog" aria-modal="true" aria-labelledby="table-settings-title"><header><div><p className="eyebrow">MANUSCRIPT · LAYOUT</p><h2 id="table-settings-title">Table settings</h2></div><button className="icon-btn" onClick={() => setTableDialogOpen(false)} aria-label="Close"><X size={17}/></button></header><div className="settings-grid">{!editor.isActive('table') && <><label>Rows<input type="number" min="1" max="30" value={tableRows} onChange={e=>setTableRows(Number(e.target.value))}/></label><label>Columns<input type="number" min="1" max="12" value={tableCols} onChange={e=>setTableCols(Number(e.target.value))}/></label></>}<label>Appearance<select value={tableStyle} onChange={e=>setTableStyle(e.target.value)}><option value="grid">Full grid</option><option value="horizontal">Horizontal rules</option><option value="minimal">Minimal</option></select></label><label>Width<select value={tableWidth} onChange={e=>setTableWidth(e.target.value)}><option value="100%">Full width</option><option value="85%">85%</option><option value="70%">70%</option><option value="50%">50%</option></select></label></div>{editor.isActive('table') ? <p className="settings-note">Change the table structure from its right-click menu. These settings control its appearance.</p> : <label className="settings-check"><input type="checkbox" checked={tableHeader} onChange={e=>setTableHeader(e.target.checked)}/> First row is a header</label>}<footer><button className="secondary-action" onClick={()=>setTableDialogOpen(false)}>Cancel</button><button className="primary-action" onClick={confirmInsertTable}><Check size={15}/> {editor.isActive('table')?'Apply settings':'Insert table'}</button></footer></section></div>}
    {imageDialogOpen && <div className="modal-backdrop" onMouseDown={e => {if(e.target===e.currentTarget)setImageDialogOpen(false);}}><section className="settings-dialog" role="dialog" aria-modal="true" aria-labelledby="image-settings-title"><header><div><p className="eyebrow">MANUSCRIPT · MEDIA</p><h2 id="image-settings-title">Image settings</h2></div><button className="icon-btn" onClick={() => setImageDialogOpen(false)} aria-label="Close"><X size={17}/></button></header><div className="settings-grid"><label>Image width<select value={imageWidth} onChange={e=>setImageWidth(e.target.value)}><option value="25%">25%</option><option value="40%">40%</option><option value="50%">50%</option><option value="70%">70%</option><option value="85%">85%</option><option value="100%">100%</option></select></label><label>Alignment<select value={imageAlignment} onChange={e=>setImageAlignment(e.target.value)}><option value="left">Left</option><option value="center">Center</option><option value="right">Right</option></select></label></div><label className="settings-field">Alternative text<input value={imageAlt} onChange={e=>setImageAlt(e.target.value)} placeholder="Describe the image"/></label><footer><button className="secondary-action" onClick={() => setImageDialogOpen(false)}>Cancel</button><button className="primary-action" onClick={applyImageSettings}><Check size={15}/> Apply</button></footer></section></div>}
    {watermarkOpen && <div className="modal-backdrop" onMouseDown={e => {if(e.target===e.currentTarget)setWatermarkOpen(false);}}><section className="settings-dialog" role="dialog" aria-modal="true" aria-labelledby="watermark-title"><header><div><p className="eyebrow">MANUSCRIPT · PAGE DESIGN</p><h2 id="watermark-title">Watermark</h2></div><button className="icon-btn" onClick={() => setWatermarkOpen(false)} aria-label="Close"><X size={17}/></button></header><label className="settings-field">Text<input value={watermarkText} onChange={e=>setWatermarkText(e.target.value)} placeholder="e.g. CONFIDENTIAL"/></label><div className="settings-grid"><label>Opacity<input type="range" min="0.03" max="0.3" step="0.01" value={watermarkOpacity} onChange={e=>setWatermarkOpacity(Number(e.target.value))}/></label><label>Size<input type="range" min="22" max="80" value={watermarkSize} onChange={e=>setWatermarkSize(Number(e.target.value))}/></label><label>Angle<select value={watermarkAngle} onChange={e=>setWatermarkAngle(Number(e.target.value))}><option value="-45">Diagonal</option><option value="0">Horizontal</option><option value="45">Diagonal reverse</option></select></label><label>Colour<input type="color" value={watermarkColor} onChange={e=>setWatermarkColor(e.target.value)}/></label></div><div className="watermark-preview" style={{color:watermarkColor,opacity:watermarkOpacity,fontSize:`${Math.min(36,watermarkSize/1.5)}px`,transform:`rotate(${watermarkAngle}deg)`}}>{watermarkText || 'Your watermark'}</div><footer><button className="text-btn" onClick={()=>{setWatermarkText('');localStorage.removeItem('manuscript-watermark-text');}}>Remove watermark</button><button className="secondary-action" onClick={()=>setWatermarkOpen(false)}>Cancel</button><button className="primary-action" onClick={saveWatermark}><Check size={15}/> Save</button></footer></section></div>}
    {pageSetupOpen && <div className="modal-backdrop" onMouseDown={e => {if(e.target===e.currentTarget)setPageSetupOpen(false);}}><section className="settings-dialog page-setup-dialog" role="dialog" aria-modal="true" aria-labelledby="page-setup-title"><header><div><p className="eyebrow">MANUSCRIPT · PAGE LAYOUT</p><h2 id="page-setup-title">Page setup</h2></div><button className="icon-btn" onClick={() => setPageSetupOpen(false)} aria-label="Close"><X size={17}/></button></header><p className="settings-note">Choose the paper format and margins. Settings are saved with this document and applied to the live page layout.</p><div className="settings-grid"><label>Paper size<select value={pageLayoutDraft.size} onChange={e=>setPageLayoutDraft(v=>({...v,size:e.target.value as PageLayout['size']}))}><option value="A4">A4</option><option value="Letter">Letter</option><option value="Legal">Legal</option><option value="Custom">Custom</option></select></label><label>Orientation<select value={pageLayoutDraft.orientation} onChange={e=>setPageLayoutDraft(v=>({...v,orientation:e.target.value as PageLayout['orientation']}))}><option value="Portrait">Portrait</option><option value="Landscape">Landscape</option></select></label>{pageLayoutDraft.size==='Custom' && <><label>Width (mm)<input type="number" min="100" max="500" value={pageLayoutDraft.customWidthMm} onChange={e=>setPageLayoutDraft(v=>({...v,customWidthMm:Number(e.target.value)}))}/></label><label>Height (mm)<input type="number" min="100" max="700" value={pageLayoutDraft.customHeightMm} onChange={e=>setPageLayoutDraft(v=>({...v,customHeightMm:Number(e.target.value)}))}/></label></>}</div><p className="settings-section-title">Margins (mm)</p><div className="settings-grid page-margin-grid">{(['top','right','bottom','left'] as const).map(side=><label key={side}>{side[0].toUpperCase()+side.slice(1)}<input type="number" min="0" max="60" step="1" value={pageLayoutDraft.marginsMm[side]} onChange={e=>setPageLayoutDraft(v=>({...v,marginsMm:{...v.marginsMm,[side]:Number(e.target.value)}}))}/></label>)}</div><label className="settings-check"><input type="checkbox" checked={pageLayoutDraft.border} onChange={e=>setPageLayoutDraft(v=>({...v,border:e.target.checked}))}/> Show page border</label>{pageLayoutDraft.border && <label className="settings-field">Border colour<input type="color" value={pageLayoutDraft.borderColor} onChange={e=>setPageLayoutDraft(v=>({...v,borderColor:e.target.value}))}/></label>}<label className="settings-field">Header / footer colour<input type="color" value={pageLayoutDraft.headerFooterColor} onChange={e=>setPageLayoutDraft(v=>({...v,headerFooterColor:e.target.value}))}/></label><label className="settings-field">Header text<input value={pageLayoutDraft.headerText} maxLength={180} onChange={e=>setPageLayoutDraft(v=>({...v,headerText:e.target.value}))} placeholder="Optional repeating header"/></label><label className="settings-field">Footer text<input value={pageLayoutDraft.footerText} maxLength={180} onChange={e=>setPageLayoutDraft(v=>({...v,footerText:e.target.value}))} placeholder="Optional repeating footer"/></label><p className="settings-section-title">Page numbers</p><div className="settings-grid"><label>Position<select aria-label="Page number position" value={pageLayoutDraft.pageNumberPosition} onChange={e=>setPageLayoutDraft(v=>({...v,pageNumberPosition:e.target.value as PageLayout['pageNumberPosition']}))}><option value="header-left">Header · Left</option><option value="header-center">Header · Centre</option><option value="header-right">Header · Right</option><option value="footer-left">Footer · Left</option><option value="footer-center">Footer · Centre</option><option value="footer-right">Footer · Right</option></select></label><label>Format<select aria-label="Page number format" value={pageLayoutDraft.pageNumberFormat} onChange={e=>setPageLayoutDraft(v=>({...v,pageNumberFormat:e.target.value as PageLayout['pageNumberFormat']}))}><option value="number">1</option><option value="label">Page 1</option><option value="total">Page 1 of total</option></select></label></div><label className="settings-check"><input type="checkbox" checked={pageLayoutDraft.showFirstPageNumber} onChange={e=>setPageLayoutDraft(v=>({...v,showFirstPageNumber:e.target.checked}))}/> Show page number on first page</label><label className="settings-check"><input type="checkbox" checked={pageLayoutDraft.alternatePageNumbers} onChange={e=>setPageLayoutDraft(v=>({...v,alternatePageNumbers:e.target.checked}))}/> Alternate page-number sides on facing pages</label><footer><button className="text-btn" onClick={()=>setPageSetupOpen(false)}>Cancel</button><button className="secondary-action" onClick={()=>{setPageLayoutDraft(DEFAULT_PAGE_LAYOUT);void savePageLayout(DEFAULT_PAGE_LAYOUT);}}>Reset</button><button className="primary-action" onClick={()=>void savePageLayout(pageLayoutDraft)}><Check size={15}/> Apply layout</button></footer></section></div>}
    {pageDesignOpen && <div className="modal-backdrop" onMouseDown={e => {if(e.target===e.currentTarget)setPageDesignOpen(false);}}><section className="settings-dialog page-design-dialog" role="dialog" aria-modal="true" aria-labelledby="page-design-title"><header><div><p className="eyebrow">MANUSCRIPT · PAGE DESIGN</p><h2 id="page-design-title">Page colour</h2></div><button className="icon-btn" onClick={() => setPageDesignOpen(false)} aria-label="Close"><X size={17}/></button></header><p className="settings-note">Choose a paper tone for this document. The setting is saved with the document on this device.</p><div className="page-colour-swatches">{[{name:'White',value:'#ffffff'},{name:'Warm white',value:'#fffdf7'},{name:'Ivory',value:'#f7f1e3'},{name:'Soft grey',value:'#f1f1ef'},{name:'Pale blue',value:'#eef4fb'},{name:'Pale green',value:'#eff5ed'},{name:'Pale rose',value:'#fbf0f1'},{name:'Pale yellow',value:'#fff8df'}].map(option=><button key={option.value} type="button" className={pageColor.toLowerCase()===option.value?'selected':''} onClick={()=>changePageColor(option.value)} aria-label={option.name} title={option.name} style={{'--swatch':option.value} as React.CSSProperties}><span/>{option.name}</button>)}</div><label className="settings-field page-custom-colour">Custom paper colour<input type="color" value={pageColor} onChange={e=>changePageColor(e.target.value)}/></label><footer><button className="secondary-action" onClick={()=>{changePageColor('#ffffff');setPageDesignOpen(false);}}>Reset to white</button><button className="primary-action" onClick={()=>setPageDesignOpen(false)}><Check size={15}/> Done</button></footer></section></div>}
    {tutorialStep !== null && <div className="tutorial-backdrop"><section className="tutorial-card" role="dialog" aria-modal="true" aria-labelledby="tutorial-title"><p className="eyebrow">MANUSCRIPT · QUICK TOUR · {tutorialStep+1}/{TUTORIAL_STEPS.length}</p><h2 id="tutorial-title">{TUTORIAL_STEPS[tutorialStep].title}</h2><p>{TUTORIAL_STEPS[tutorialStep].body}</p><div className="tutorial-actions"><button className="text-btn" onClick={() => setTutorialStep(null)}>Exit tour</button><span/><button className="secondary-action" disabled={tutorialStep===0} onClick={() => setTutorialStep(tutorialStep-1)}><ChevronLeft size={15}/> Back</button><button className="primary-action" onClick={() => {if(tutorialStep===0){void createDocument();setTutorialStep(1);}else if(tutorialStep===TUTORIAL_STEPS.length-1){setTutorialStep(null);}else{setTutorialStep(tutorialStep+1);}}}>{tutorialStep===TUTORIAL_STEPS.length-1?'Finish':'Next'} <ChevronRight size={15}/></button></div></section></div>}
  </main>;
}
