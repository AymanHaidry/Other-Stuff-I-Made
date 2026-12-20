import Dexie, { type Table } from 'dexie';

export type PageLayout = {
  size: 'A4' | 'Letter' | 'Legal' | 'Custom';
  orientation: 'Portrait' | 'Landscape';
  customWidthMm: number;
  customHeightMm: number;
  marginsMm: { top: number; right: number; bottom: number; left: number };
  border: boolean;
  borderColor: string;
  headerFooterColor: string;
  headerText: string;
  footerText: string;
  pageNumberPosition: 'header-left' | 'header-center' | 'header-right' | 'footer-left' | 'footer-center' | 'footer-right';
  pageNumberFormat: 'number' | 'label' | 'total';
  showFirstPageNumber: boolean;
  alternatePageNumbers: boolean;
};

export const DEFAULT_PAGE_LAYOUT: PageLayout = {
  size: 'A4',
  orientation: 'Portrait',
  customWidthMm: 210,
  customHeightMm: 297,
  marginsMm: { top: 25, right: 22, bottom: 25, left: 22 },
  border: false,
  borderColor: '#d6d6d8',
  headerFooterColor: '#777777',
  headerText: '',
  footerText: '',
  pageNumberPosition: 'footer-right',
  pageNumberFormat: 'label',
  showFirstPageNumber: true,
  alternatePageNumbers: false,
};

export type ManuscriptDocument = {
  id: string;
  title: string;
  content: string;
  pageColor?: string;
  pageLayout?: PageLayout;
  updatedAt: number;
  createdAt: number;
};

class ManuscriptDB extends Dexie {
  documents!: Table<ManuscriptDocument, string>;

  constructor() {
    // Keep the existing database name so current users do not lose local documents.
    super('continuum-local');
    this.version(1).stores({ documents: 'id, updatedAt' });
  }
}

export const db = new ManuscriptDB();

export async function saveDocument(doc: ManuscriptDocument): Promise<void> {
  if (!doc.id || typeof doc.content !== 'string' || typeof doc.title !== 'string') {
    throw new TypeError('A document requires an id, title and string content.');
  }

  await db.transaction('rw', db.documents, async () => {
    await db.documents.put({
      ...doc,
      title: doc.title.trim() || 'Untitled document',
      updatedAt: Math.max(doc.updatedAt, Date.now()),
    });
  });
}


export function normalizePageLayout(layout?: (Partial<Omit<PageLayout, 'marginsMm'>> & { marginsMm?: Partial<PageLayout['marginsMm']> }) | null): PageLayout {
  return {
    ...DEFAULT_PAGE_LAYOUT,
    ...layout,
    marginsMm: { ...DEFAULT_PAGE_LAYOUT.marginsMm, ...(layout?.marginsMm ?? {}) },
  };
}
