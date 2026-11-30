import type {
  OfflinePaper,
  PaperBookmark,
  ReaderSettings,
  ReadingCollection,
  SearchAlert,
} from '../types/arxiv';

const DB_NAME = 'arxivlab_mobile_db';
const DB_VERSION = 1;

const SETTINGS_KEY = 'arxivlab_reader_settings_v1';
const BOOKMARKS_FALLBACK_KEY = 'arxivlab_bookmarks_v1';
const COLLECTIONS_FALLBACK_KEY = 'arxivlab_collections_v1';
const ALERTS_FALLBACK_KEY = 'arxivlab_alerts_v1';
const OFFLINE_FALLBACK_KEY = 'arxivlab_offline_v1';

export const DEFAULT_COLLECTIONS: ReadingCollection[] = [
  { id: 'reading-list', name: 'Reading List', createdAt: '2026-11-01T00:00:00Z' },
  { id: 'core-methods', name: 'Core Methods', createdAt: '2026-11-01T00:00:00Z' },
  { id: 'to-cite', name: 'To Cite', createdAt: '2026-11-01T00:00:00Z' },
];

export const DEFAULT_ALERTS: SearchAlert[] = [
  {
    id: 'alert-mobile-inference',
    title: 'Long-Context Mobile Inference',
    query: 'mobile inference',
    category: 'cs.LG',
    authorFilter: '',
    frequency: 'daily',
    enabled: true,
    createdAt: '2026-11-25T10:00:00Z',
    lastCheckedAt: null,
    seenPaperIds: [],
    matchedPapers: [],
    unreadCount: 0,
  },
  {
    id: 'alert-agent-verification',
    title: 'Research Agent Verification',
    query: 'agents verification',
    category: 'cs.AI',
    authorFilter: '',
    frequency: 'weekly',
    enabled: true,
    createdAt: '2026-11-26T10:00:00Z',
    lastCheckedAt: null,
    seenPaperIds: [],
    matchedPapers: [],
    unreadCount: 0,
  },
];

export const DEFAULT_READER_SETTINGS: ReaderSettings = {
  fontSize: 'md',
  fontFamily: 'serif',
  surfaceTheme: 'paper',
  appTheme: 'light',
};

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('bookmarks')) {
        db.createObjectStore('bookmarks', { keyPath: 'paper.id' });
      }
      if (!db.objectStoreNames.contains('collections')) {
        db.createObjectStore('collections', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('offlinePapers')) {
        db.createObjectStore('offlinePapers', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('offlinePdfs')) {
        db.createObjectStore('offlinePdfs', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('alerts')) {
        db.createObjectStore('alerts', { keyPath: 'id' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IndexedDB open failed'));
  });
}

async function idbGetAll<T>(storeName: string): Promise<T[]> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.getAll();
    req.onsuccess = () => resolve((req.result as T[]) || []);
    req.onerror = () => reject(req.error);
  });
}

async function idbPut<T>(storeName: string, value: T): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const req = store.put(value);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

async function idbDelete(storeName: string, key: string): Promise<void> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readwrite');
    const store = tx.objectStore(storeName);
    const req = store.delete(key);
    req.onsuccess = () => resolve();
    req.onerror = () => reject(req.error);
  });
}

async function idbGet<T>(storeName: string, key: string): Promise<T | null> {
  const db = await openDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, 'readonly');
    const store = tx.objectStore(storeName);
    const req = store.get(key);
    req.onsuccess = () => resolve((req.result as T) || null);
    req.onerror = () => reject(req.error);
  });
}

function readLocalJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeLocalJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors on fallback mirror
  }
}

export function loadReaderSettings(): ReaderSettings {
  return {
    ...DEFAULT_READER_SETTINGS,
    ...readLocalJson<Partial<ReaderSettings>>(SETTINGS_KEY, {}),
  };
}

export function saveReaderSettings(settings: ReaderSettings): void {
  writeLocalJson(SETTINGS_KEY, settings);
}

export async function loadBookmarks(): Promise<PaperBookmark[]> {
  try {
    const items = await idbGetAll<PaperBookmark>('bookmarks');
    if (items.length > 0) return items;
  } catch {
    // Fallback below
  }
  return readLocalJson<PaperBookmark[]>(BOOKMARKS_FALLBACK_KEY, []);
}

export async function saveBookmarkRecord(bookmark: PaperBookmark): Promise<void> {
  try {
    await idbPut('bookmarks', bookmark);
  } catch {
    // Fallback handled below
  }
  const existing = readLocalJson<PaperBookmark[]>(BOOKMARKS_FALLBACK_KEY, []);
  const next = [bookmark, ...existing.filter((b) => b.paper.id !== bookmark.paper.id)];
  writeLocalJson(BOOKMARKS_FALLBACK_KEY, next);
}

export async function deleteBookmarkRecord(paperId: string): Promise<void> {
  try {
    await idbDelete('bookmarks', paperId);
  } catch {
    // Fallback handled below
  }
  const existing = readLocalJson<PaperBookmark[]>(BOOKMARKS_FALLBACK_KEY, []);
  writeLocalJson(
    BOOKMARKS_FALLBACK_KEY,
    existing.filter((b) => b.paper.id !== paperId)
  );
}

export async function loadCollections(): Promise<ReadingCollection[]> {
  try {
    const items = await idbGetAll<ReadingCollection>('collections');
    if (items.length > 0) return items;
  } catch {
    // Fallback below
  }
  const local = readLocalJson<ReadingCollection[]>(COLLECTIONS_FALLBACK_KEY, []);
  if (local.length > 0) return local;

  for (const col of DEFAULT_COLLECTIONS) {
    try {
      await idbPut('collections', col);
    } catch {
      // Ignore
    }
  }
  writeLocalJson(COLLECTIONS_FALLBACK_KEY, DEFAULT_COLLECTIONS);
  return DEFAULT_COLLECTIONS;
}

export async function saveCollectionRecord(collection: ReadingCollection): Promise<void> {
  try {
    await idbPut('collections', collection);
  } catch {
    // Ignore
  }
  const existing = readLocalJson<ReadingCollection[]>(COLLECTIONS_FALLBACK_KEY, DEFAULT_COLLECTIONS);
  const next = [...existing.filter((c) => c.id !== collection.id), collection];
  writeLocalJson(COLLECTIONS_FALLBACK_KEY, next);
}

export async function loadOfflinePapers(): Promise<OfflinePaper[]> {
  try {
    const items = await idbGetAll<OfflinePaper>('offlinePapers');
    if (items.length > 0) return items;
  } catch {
    // Fallback below
  }
  return readLocalJson<OfflinePaper[]>(OFFLINE_FALLBACK_KEY, []);
}

export async function saveOfflinePaperRecord(
  offlinePaper: OfflinePaper,
  pdfBlob?: Blob | null
): Promise<void> {
  try {
    await idbPut('offlinePapers', offlinePaper);
    if (pdfBlob) {
      await idbPut('offlinePdfs', { id: offlinePaper.id, blob: pdfBlob });
    }
  } catch {
    // Ignore
  }
  const existing = readLocalJson<OfflinePaper[]>(OFFLINE_FALLBACK_KEY, []);
  const next = [offlinePaper, ...existing.filter((p) => p.id !== offlinePaper.id)];
  writeLocalJson(OFFLINE_FALLBACK_KEY, next);
}

export async function getOfflinePdfBlob(paperId: string): Promise<Blob | null> {
  try {
    const record = await idbGet<{ id: string; blob: Blob }>('offlinePdfs', paperId);
    return record?.blob || null;
  } catch {
    return null;
  }
}

export async function deleteOfflinePaperRecord(paperId: string): Promise<void> {
  try {
    await idbDelete('offlinePapers', paperId);
    await idbDelete('offlinePdfs', paperId);
  } catch {
    // Ignore
  }
  const existing = readLocalJson<OfflinePaper[]>(OFFLINE_FALLBACK_KEY, []);
  writeLocalJson(
    OFFLINE_FALLBACK_KEY,
    existing.filter((p) => p.id !== paperId)
  );
}

export async function loadSearchAlerts(): Promise<SearchAlert[]> {
  try {
    const items = await idbGetAll<SearchAlert>('alerts');
    if (items.length > 0) return items;
  } catch {
    // Fallback below
  }
  const local = readLocalJson<SearchAlert[]>(ALERTS_FALLBACK_KEY, []);
  if (local.length > 0) return local;

  const initializedKey = 'arxivlab_alerts_seeded_v1';
  if (!localStorage.getItem(initializedKey)) {
    localStorage.setItem(initializedKey, '1');
    for (const alert of DEFAULT_ALERTS) {
      try {
        await idbPut('alerts', alert);
      } catch {
        // Ignore
      }
    }
    writeLocalJson(ALERTS_FALLBACK_KEY, DEFAULT_ALERTS);
    return DEFAULT_ALERTS;
  }
  return [];
}

export async function saveSearchAlertRecord(alert: SearchAlert): Promise<void> {
  try {
    await idbPut('alerts', alert);
  } catch {
    // Ignore
  }
  const existing = readLocalJson<SearchAlert[]>(ALERTS_FALLBACK_KEY, []);
  const next = [alert, ...existing.filter((a) => a.id !== alert.id)];
  writeLocalJson(ALERTS_FALLBACK_KEY, next);
}

export async function deleteSearchAlertRecord(alertId: string): Promise<void> {
  try {
    await idbDelete('alerts', alertId);
  } catch {
    // Ignore
  }
  const existing = readLocalJson<SearchAlert[]>(ALERTS_FALLBACK_KEY, []);
  writeLocalJson(
    ALERTS_FALLBACK_KEY,
    existing.filter((a) => a.id !== alertId)
  );
}
