import React, { useMemo, useState } from 'react';
import { Bookmark, CheckCircle2, FolderPlus } from 'lucide-react';
import type {
  ArxivPaper,
  OfflinePaper,
  PaperBookmark,
  ReadingCollection,
} from '../types/arxiv';
import { formatBibTeX } from '../utils/arxivParser';
import { PaperCard } from './PaperCard';

interface BookmarksViewProps {
  bookmarks: PaperBookmark[];
  collections: ReadingCollection[];
  offlineMap: Map<string, OfflinePaper>;
  downloadingIds: Record<string, boolean>;
  onOpenPaper: (paper: ArxivPaper) => void;
  onToggleBookmark: (paper: ArxivPaper) => void;
  onUpdateBookmark: (
    paper: ArxivPaper,
    patch: Partial<Pick<PaperBookmark, 'collectionId' | 'isRead' | 'notes'>>
  ) => void;
  onCreateCollection: (name: string) => Promise<ReadingCollection | null>;
  onSaveOffline: (paper: ArxivPaper) => void;
  onExploreDiscover: () => void;
}

export const BookmarksView: React.FC<BookmarksViewProps> = ({
  bookmarks,
  collections,
  offlineMap,
  downloadingIds,
  onOpenPaper,
  onToggleBookmark,
  onUpdateBookmark,
  onCreateCollection,
  onSaveOffline,
  onExploreDiscover,
}) => {
  const [selectedCollection, setSelectedCollection] = useState<string>('all');
  const [readFilter, setReadFilter] = useState<'all' | 'unread' | 'read'>('all');
  const [newColName, setNewColName] = useState('');
  const [showNewColForm, setShowNewColForm] = useState(false);
  const [copiedBib, setCopiedBib] = useState(false);

  const filtered = useMemo(() => {
    return bookmarks.filter((b) => {
      if (selectedCollection !== 'all' && b.collectionId !== selectedCollection) return false;
      if (readFilter === 'unread' && b.isRead) return false;
      if (readFilter === 'read' && !b.isRead) return false;
      return true;
    });
  }, [bookmarks, selectedCollection, readFilter]);

  const handleAddCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newColName.trim()) return;
    const created = await onCreateCollection(newColName);
    if (created) {
      setNewColName('');
      setShowNewColForm(false);
      setSelectedCollection(created.id);
    }
  };

  const handleCopyAllBibTeX = async () => {
    const content = filtered.map((b) => formatBibTeX(b.paper)).join('\n\n');
    try {
      await navigator.clipboard.writeText(content);
      setCopiedBib(true);
      setTimeout(() => setCopiedBib(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <section aria-label="Bookmarked papers" className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Saved Bookmarks
          </h2>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400 tabular-nums">
            {bookmarks.length} {bookmarks.length === 1 ? 'paper' : 'papers'} organized across{' '}
            {collections.length} collections
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowNewColForm((prev) => !prev)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#131922] dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <FolderPlus className="h-4 w-4" aria-hidden="true" />
            <span>New Collection</span>
          </button>

          {filtered.length > 0 && (
            <button
              type="button"
              onClick={handleCopyAllBibTeX}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 whitespace-nowrap"
            >
              <span>{copiedBib ? 'Copied BibTeX' : 'Copy BibTeX'}</span>
            </button>
          )}
        </div>
      </div>

      {showNewColForm && (
        <form
          onSubmit={handleAddCollection}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#131922]"
        >
          <label htmlFor="new-collection-input" className="sr-only">
            Collection name
          </label>
          <input
            id="new-collection-input"
            type="text"
            value={newColName}
            onChange={(e) => setNewColName(e.target.value)}
            placeholder="Collection name (e.g., Diffusion Architectures)"
            className="h-11 flex-1 rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#B31B1B] focus:outline-none dark:border-slate-700 dark:bg-[#0B0F14] dark:text-slate-100"
          />
          <button
            type="submit"
            className="min-h-[44px] rounded-xl bg-[#B31B1B] px-4 text-sm font-semibold text-white hover:bg-[#991B1B]"
          >
            Create
          </button>
        </form>
      )}

      {/* Collection & Read Status Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <button
            type="button"
            onClick={() => setSelectedCollection('all')}
            aria-pressed={selectedCollection === 'all'}
            className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
              selectedCollection === 'all'
                ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-[#131922] dark:text-slate-300'
            }`}
          >
            All Saved ({bookmarks.length})
          </button>
          {collections.map((col) => {
            const count = bookmarks.filter((b) => b.collectionId === col.id).length;
            const active = selectedCollection === col.id;
            return (
              <button
                key={col.id}
                type="button"
                onClick={() => setSelectedCollection(col.id)}
                aria-pressed={active}
                className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-[#131922] dark:text-slate-300'
                }`}
              >
                {col.name} ({count})
              </button>
            );
          })}
        </div>

        <div className="inline-flex rounded-lg border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#131922] self-start">
          {(['all', 'unread', 'read'] as const).map((status) => (
            <button
              key={status}
              type="button"
              onClick={() => setReadFilter(status)}
              aria-pressed={readFilter === status}
              className={`min-h-[32px] rounded-md px-3 text-xs font-medium capitalize transition-colors ${
                readFilter === status
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-[#131922]">
          <Bookmark className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
          <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-slate-100">
            No bookmarked papers here yet
          </h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Bookmark papers from the Discover feed to save notes, BibTeX, and reading status.
          </p>
          <button
            type="button"
            onClick={onExploreDiscover}
            className="mt-4 min-h-[44px] rounded-xl bg-[#B31B1B] px-5 text-sm font-semibold text-white hover:bg-[#991B1B]"
          >
            Browse Papers
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((item) => (
            <PaperCard
              key={item.paper.id}
              paper={item.paper}
              isBookmarked
              isOfflineCached={offlineMap.has(item.paper.id)}
              isDownloadingOffline={Boolean(downloadingIds[item.paper.id])}
              isRead={item.isRead}
              onOpenPaper={onOpenPaper}
              onToggleBookmark={onToggleBookmark}
              onSaveOffline={onSaveOffline}
              footerExtra={
                <div className="flex items-center justify-between gap-2 text-xs">
                  <select
                    aria-label={`Collection for ${item.paper.title}`}
                    value={item.collectionId}
                    onChange={(e) =>
                      onUpdateBookmark(item.paper, { collectionId: e.target.value })
                    }
                    className="min-h-[36px] rounded-lg border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-700 dark:border-slate-700 dark:bg-[#0B0F14] dark:text-slate-200"
                  >
                    {collections.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => onUpdateBookmark(item.paper, { isRead: !item.isRead })}
                    className="inline-flex min-h-[36px] items-center gap-1 rounded-lg px-2.5 font-medium text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{item.isRead ? 'Mark Unread' : 'Mark Read'}</span>
                  </button>
                </div>
              }
            />
          ))}
        </div>
      )}
    </section>
  );
};
