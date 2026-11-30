import { useCallback, useEffect, useMemo, useState } from 'react';
import type {
  ArxivPaper,
  OfflinePaper,
  PaperBookmark,
  ReadingCollection,
} from '../types/arxiv';
import { buildStructuredOfflineSections, formatBibTeX } from '../utils/arxivParser';
import {
  DEFAULT_COLLECTIONS,
  deleteBookmarkRecord,
  deleteOfflinePaperRecord,
  getOfflinePdfBlob,
  loadBookmarks,
  loadCollections,
  loadOfflinePapers,
  saveBookmarkRecord,
  saveCollectionRecord,
  saveOfflinePaperRecord,
} from '../utils/storage';

export function useLibrary() {
  const [bookmarks, setBookmarks] = useState<PaperBookmark[]>([]);
  const [collections, setCollections] = useState<ReadingCollection[]>(DEFAULT_COLLECTIONS);
  const [offlinePapers, setOfflinePapers] = useState<OfflinePaper[]>([]);
  const [downloadingIds, setDownloadingIds] = useState<Record<string, boolean>>({});
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    let active = true;
    Promise.all([loadBookmarks(), loadCollections(), loadOfflinePapers()])
      .then(([b, c, o]) => {
        if (!active) return;
        setBookmarks(b.sort((x, y) => y.savedAt.localeCompare(x.savedAt)));
        setCollections(c);
        setOfflinePapers(o.sort((x, y) => y.cachedAt.localeCompare(x.cachedAt)));
        setHydrated(true);
      })
      .catch(() => {
        if (active) setHydrated(true);
      });
    return () => {
      active = false;
    };
  }, []);

  const bookmarkMap = useMemo(() => {
    const map = new Map<string, PaperBookmark>();
    for (const b of bookmarks) map.set(b.paper.id, b);
    return map;
  }, [bookmarks]);

  const offlineMap = useMemo(() => {
    const map = new Map<string, OfflinePaper>();
    for (const o of offlinePapers) map.set(o.id, o);
    return map;
  }, [offlinePapers]);

  const totalOfflineBytes = useMemo(
    () => offlinePapers.reduce((acc, item) => acc + item.sizeBytes, 0),
    [offlinePapers]
  );

  const toggleBookmark = useCallback(
    async (paper: ArxivPaper, collectionId = 'reading-list') => {
      const existing = bookmarkMap.get(paper.id);
      if (existing) {
        setBookmarks((prev) => prev.filter((b) => b.paper.id !== paper.id));
        await deleteBookmarkRecord(paper.id);
        return false;
      }
      const next: PaperBookmark = {
        paper,
        savedAt: new Date().toISOString(),
        collectionId,
        isRead: false,
        notes: '',
      };
      setBookmarks((prev) => [next, ...prev]);
      await saveBookmarkRecord(next);
      return true;
    },
    [bookmarkMap]
  );

  const updateBookmark = useCallback(
    async (
      paper: ArxivPaper,
      patch: Partial<Pick<PaperBookmark, 'collectionId' | 'isRead' | 'notes'>>
    ) => {
      const existing = bookmarkMap.get(paper.id);
      const updated: PaperBookmark = existing
        ? { ...existing, ...patch }
        : {
            paper,
            savedAt: new Date().toISOString(),
            collectionId: patch.collectionId ?? 'reading-list',
            isRead: patch.isRead ?? false,
            notes: patch.notes ?? '',
          };

      setBookmarks((prev) => [updated, ...prev.filter((b) => b.paper.id !== paper.id)]);
      await saveBookmarkRecord(updated);
    },
    [bookmarkMap]
  );

  const createCollection = useCallback(async (name: string) => {
    const clean = name.trim();
    if (!clean) return null;
    const col: ReadingCollection = {
      id: clean.toLowerCase().replace(/[^a-z0-9]+/g, '-') + '-' + Date.now().toString(36),
      name: clean,
      createdAt: new Date().toISOString(),
    };
    setCollections((prev) => [...prev, col]);
    await saveCollectionRecord(col);
    return col;
  }, []);

  const downloadForOffline = useCallback(async (paper: ArxivPaper) => {
    setDownloadingIds((prev) => ({ ...prev, [paper.id]: true }));
    try {
      let sections = buildStructuredOfflineSections(paper);
      let sourceType: OfflinePaper['sourceType'] = 'abstract-structured';

      // Try fetching structured HTML sections when online
      try {
        const htmlRes = await fetch(`/api/arxiv/html/${encodeURIComponent(paper.id)}`);
        if (htmlRes.ok) {
          const htmlData = (await htmlRes.json()) as {
            sections: Array<{ heading: string; body: string }> | null;
          };
          if (htmlData.sections && htmlData.sections.length > 0) {
            sections = [
              { heading: 'Abstract', body: paper.summary },
              ...htmlData.sections,
            ];
            sourceType = 'html-parsed';
          }
        }
      } catch {
        // Use structured abstract fallback
      }

      // Attempt to download and cache PDF binary in IndexedDB
      let pdfBlob: Blob | null = null;
      try {
        const pdfRes = await fetch(`/api/arxiv/pdf/${encodeURIComponent(paper.id)}`);
        if (pdfRes.ok && pdfRes.headers.get('content-type')?.includes('pdf')) {
          pdfBlob = await pdfRes.blob();
        }
      } catch {
        pdfBlob = null;
      }

      const bibtex = formatBibTeX(paper);
      const textPayloadSize = new Blob([JSON.stringify({ paper, sections, bibtex })]).size;
      const totalBytes = textPayloadSize + (pdfBlob ? pdfBlob.size : 0);

      const record: OfflinePaper = {
        id: paper.id,
        paper,
        fullTextSections: sections,
        bibtex,
        hasPdfBlob: Boolean(pdfBlob && pdfBlob.size > 0),
        sizeBytes: totalBytes,
        cachedAt: new Date().toISOString(),
        sourceType,
      };

      await saveOfflinePaperRecord(record, pdfBlob);
      setOfflinePapers((prev) => [record, ...prev.filter((o) => o.id !== paper.id)]);
      return record;
    } finally {
      setDownloadingIds((prev) => {
        const next = { ...prev };
        delete next[paper.id];
        return next;
      });
    }
  }, []);

  const removeOfflinePaper = useCallback(async (paperId: string) => {
    setOfflinePapers((prev) => prev.filter((o) => o.id !== paperId));
    await deleteOfflinePaperRecord(paperId);
  }, []);

  const openOfflinePdf = useCallback(async (paperId: string): Promise<string | null> => {
    const blob = await getOfflinePdfBlob(paperId);
    if (!blob) return null;
    return URL.createObjectURL(blob);
  }, []);

  const exportLibraryJson = useCallback(() => {
    const payload = {
      exportedAt: new Date().toISOString(),
      app: 'arxivLab Mobile',
      bookmarks,
      collections,
    };
    return JSON.stringify(payload, null, 2);
  }, [bookmarks, collections]);

  return {
    hydrated,
    bookmarks,
    bookmarkMap,
    collections,
    offlinePapers,
    offlineMap,
    downloadingIds,
    totalOfflineBytes,
    toggleBookmark,
    updateBookmark,
    createCollection,
    downloadForOffline,
    removeOfflinePaper,
    openOfflinePdf,
    exportLibraryJson,
  };
}
