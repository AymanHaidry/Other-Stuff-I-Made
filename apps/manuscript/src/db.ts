import Dexie, { type Table } from 'dexie';

export type ManuscriptDocument = {
  id: string; title: string; content: string; updatedAt: number; createdAt: number;
};

class ContinuumDB extends Dexie {
  documents!: Table<ManuscriptDocument, string>;
  constructor() {
    super('continuum-local');
    this.version(1).stores({ documents: 'id, updatedAt' });
  }
}
export const db = new ContinuumDB();

export async function saveDocument(doc: ManuscriptDocument) {
  await db.transaction('rw', db.documents, async () => { await db.documents.put(doc); });
}
