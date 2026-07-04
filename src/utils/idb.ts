/**
 * Tiny promise-based IndexedDB key-value store (no dependencies).
 *
 * Chat history can grow larger than is comfortable for `localStorage` (5MB, and
 * synchronous), so lesson conversations are persisted here instead. One database
 * with a single `kv` object store is all we need — callers namespace their own
 * keys (e.g. `chat:<lessonId>`).
 */

const DB_NAME = 'maestro';
const STORE = 'kv';
const DB_VERSION = 1;

let dbPromise: Promise<IDBDatabase> | null = null;

function openDb(): Promise<IDBDatabase> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE)) {
        req.result.createObjectStore(STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('IndexedDB open failed'));
  });
  return dbPromise;
}

function tx<T>(mode: IDBTransactionMode, run: (store: IDBObjectStore) => IDBRequest): Promise<T> {
  return openDb().then(
    (db) =>
      new Promise<T>((resolve, reject) => {
        const store = db.transaction(STORE, mode).objectStore(STORE);
        const req = run(store);
        req.onsuccess = () => resolve(req.result as T);
        req.onerror = () => reject(req.error ?? new Error('IndexedDB request failed'));
      }),
  );
}

/** Read a value by key, or `null` if absent / IndexedDB is unavailable. */
export async function idbGet<T>(key: string): Promise<T | null> {
  try {
    const value = await tx<T | undefined>('readonly', (store) => store.get(key));
    return value ?? null;
  } catch {
    return null;
  }
}

/** Write a value by key. Silently no-ops if IndexedDB is unavailable. */
export async function idbSet<T>(key: string, value: T): Promise<void> {
  try {
    await tx('readwrite', (store) => store.put(value, key));
  } catch {
    // Non-fatal: persistence is a nicety, not a requirement.
  }
}

/** Delete a value by key. */
export async function idbDelete(key: string): Promise<void> {
  try {
    await tx('readwrite', (store) => store.delete(key));
  } catch {
    // Non-fatal.
  }
}
