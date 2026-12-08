import { BrdDocument } from '../types/brd';
import { compressJsonLlp1, decompressJsonLlp1 } from './masterCompressor';

const DB_NAME = 'brd_maker_llp1_store';
const STORE_NAME = 'compressed_docs';
const DB_VERSION = 1;

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('Failed to open IndexedDB'));
  });
}

export async function saveCompressedDocToIdb(doc: BrdDocument): Promise<{
  originalBytes: number;
  compressedBytes: number;
  savingsPct: number;
}> {
  const { container, report } = await compressJsonLlp1(doc);
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).put({
        id: doc.id,
        updatedAt: doc.updatedAt,
        payload: container,
        originalBytes: report.originalBytes,
        compressedBytes: report.compressedBytes
      });
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Graceful no-op when IndexedDB is restricted
  }
  return {
    originalBytes: report.originalBytes,
    compressedBytes: report.compressedBytes,
    savingsPct: report.savingsPct
  };
}

export async function loadAllCompressedDocsFromIdb(): Promise<BrdDocument[]> {
  try {
    const db = await openDb();
    const rows = await new Promise<Array<{ payload: Uint8Array }>>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const req = tx.objectStore(STORE_NAME).getAll();
      req.onsuccess = () => resolve((req.result || []) as Array<{ payload: Uint8Array }>);
      req.onerror = () => reject(req.error);
    });
    db.close();
    const docs: BrdDocument[] = [];
    for (const row of rows) {
      if (row.payload) {
        docs.push(await decompressJsonLlp1<BrdDocument>(row.payload));
      }
    }
    return docs;
  } catch {
    return [];
  }
}

export async function deleteCompressedDocFromIdb(id: string): Promise<void> {
  try {
    const db = await openDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      tx.objectStore(STORE_NAME).delete(id);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Graceful no-op
  }
}
