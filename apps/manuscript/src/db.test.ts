import 'fake-indexeddb/auto';
import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { db, saveDocument, normalizePageLayout, type ManuscriptDocument } from './db';

describe('Manuscript local document store', () => {
  it('normalises documents saved before page-number settings existed', () => {
    const legacy = normalizePageLayout({
      size: 'Letter',
      orientation: 'Landscape',
      marginsMm: { top: 18, left: 16 },
    });
    expect(legacy).toMatchObject({
      size: 'Letter',
      orientation: 'Landscape',
      marginsMm: { top: 18, right: 22, bottom: 25, left: 16 },
      pageNumberPosition: 'footer-right',
      pageNumberFormat: 'label',
      showFirstPageNumber: true,
      alternatePageNumbers: false,
    });
  });


  beforeEach(async () => {
    await db.documents.clear();
  });

  afterAll(async () => {
    db.close();
  });

  it('creates and reads a document from IndexedDB', async () => {
    const now = Date.now();
    const document: ManuscriptDocument = {
      id: 'document-1',
      title: 'A first draft',
      content: '<p>Hello, North.</p>',
      createdAt: now,
      updatedAt: now,
    };

    await saveDocument(document);

    await expect(db.documents.get('document-1')).resolves.toMatchObject({
      id: document.id,
      title: document.title,
      content: document.content,
      createdAt: document.createdAt,
    });
    const stored = await db.documents.get('document-1');
    expect(stored?.updatedAt).toBeGreaterThanOrEqual(now);
  });

  it('persists page colour as document metadata', async () => {
    const now = Date.now();
    await saveDocument({
      id: 'document-page-colour',
      title: 'Coloured paper',
      content: '<p>Readable on ivory.</p>',
      pageColor: '#f7f1e3',
      createdAt: now,
      updatedAt: now,
    });

    await expect(db.documents.get('document-page-colour')).resolves.toMatchObject({
      pageColor: '#f7f1e3',
    });
  });

  it('persists per-document page layout settings', async () => {
    const now = Date.now();
    await saveDocument({
      id: 'document-page-layout',
      title: 'Landscape letter',
      content: '<p>Page layout.</p>',
      pageLayout: {
        size: 'Letter',
        orientation: 'Landscape',
        customWidthMm: 210,
        customHeightMm: 297,
        marginsMm: { top: 20, right: 18, bottom: 20, left: 18 },
        border: true,
        borderColor: '#aabbcc',
        headerFooterColor: '#334455',
        headerText: 'Header',
        footerText: 'Footer',
        pageNumberPosition: 'header-center',
        pageNumberFormat: 'total',
        showFirstPageNumber: false,
        alternatePageNumbers: true,
      },
      createdAt: now,
      updatedAt: now,
    });
    await expect(db.documents.get('document-page-layout')).resolves.toMatchObject({
      pageLayout: { size: 'Letter', orientation: 'Landscape', marginsMm: { top: 20, left: 18 }, border: true, headerFooterColor: '#334455', pageNumberPosition: 'header-center', pageNumberFormat: 'total', showFirstPageNumber: false, alternatePageNumbers: true },
    });
  });

  it('normalises an empty title without losing content', async () => {
    const now = Date.now();
    await saveDocument({
      id: 'document-2',
      title: '   ',
      content: '<p>Keep this text.</p>',
      createdAt: now,
      updatedAt: now,
    });

    await expect(db.documents.get('document-2')).resolves.toMatchObject({
      title: 'Untitled document',
      content: '<p>Keep this text.</p>',
    });
  });

  it('updates an existing document rather than creating a duplicate', async () => {
    const now = Date.now();
    await saveDocument({
      id: 'document-3',
      title: 'Draft',
      content: '<p>Version one</p>',
      createdAt: now,
      updatedAt: now,
    });
    await saveDocument({
      id: 'document-3',
      title: 'Draft',
      content: '<p>Version two</p>',
      createdAt: now,
      updatedAt: now,
    });

    await expect(db.documents.count()).resolves.toBe(1);
    await expect(db.documents.get('document-3')).resolves.toMatchObject({
      content: '<p>Version two</p>',
    });
  });

  it('rejects malformed documents before writing', async () => {
    const invalid = {
      id: '',
      title: 'Invalid',
      content: '<p>No id</p>',
      createdAt: Date.now(),
      updatedAt: Date.now(),
    } as ManuscriptDocument;

    await expect(saveDocument(invalid)).rejects.toThrow(
      'A document requires an id, title and string content.',
    );
    await expect(db.documents.count()).resolves.toBe(0);
  });
});
