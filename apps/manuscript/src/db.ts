import Dexie, { type Table } from 'dexie';

export type ManuscriptDocument = {
  id: string;
  title: string;
  content: string;
  pageColor?: string;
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
