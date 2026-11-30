import React from 'react';
import { BookOpen, DownloadCloud, FileText, HardDrive, Trash2 } from 'lucide-react';
import type { ArxivPaper, OfflinePaper, PaperBookmark } from '../types/arxiv';
import { formatBytes, formatPaperDate } from '../utils/arxivParser';

interface OfflineViewProps {
  offlinePapers: OfflinePaper[];
  totalOfflineBytes: number;
  bookmarks: PaperBookmark[];
  downloadingIds: Record<string, boolean>;
  onOpenPaper: (paper: ArxivPaper) => void;
  onRemoveOffline: (paperId: string) => void;
  onSaveOffline: (paper: ArxivPaper) => Promise<OfflinePaper>;
  onOpenCachedPdf: (paperId: string) => Promise<string | null>;
  onExploreDiscover: () => void;
}

export const OfflineView: React.FC<OfflineViewProps> = ({
  offlinePapers,
  totalOfflineBytes,
  bookmarks,
  downloadingIds,
  onOpenPaper,
  onRemoveOffline,
  onSaveOffline,
  onOpenCachedPdf,
  onExploreDiscover,
}) => {
  const uncachedBookmarks = bookmarks.filter(
    (b) => !offlinePapers.some((o) => o.id === b.paper.id)
  );

  const handleCacheAllBookmarks = async () => {
    for (const item of uncachedBookmarks) {
      await onSaveOffline(item.paper);
    }
  };

  const handleViewPdf = async (paperId: string) => {
    const objectUrl = await onOpenCachedPdf(paperId);
    if (objectUrl) {
      const link = document.createElement('a');
      link.href = objectUrl;
      link.download = `${paperId}.pdf`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(objectUrl), 10000);
    }
  };

  return (
    <section aria-label="Offline reading library" className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Offline Reading
          </h2>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            Cached abstracts, full sections, and PDFs stored locally on your device.
          </p>
        </div>

        {uncachedBookmarks.length > 0 && (
          <button
            type="button"
            onClick={() => {
              void handleCacheAllBookmarks();
            }}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#B31B1B] px-4 text-xs font-semibold text-white hover:bg-[#991B1B] whitespace-nowrap self-start sm:self-auto"
          >
            <DownloadCloud className="h-4 w-4" aria-hidden="true" />
            <span>Cache {uncachedBookmarks.length} Bookmarked</span>
          </button>
        )}
      </div>

      {/* Storage summary bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4 dark:border-slate-800 dark:bg-[#131922]">
        <div className="flex items-center gap-3">
          <HardDrive className="h-5 w-5 text-[#B31B1B] dark:text-red-400" aria-hidden="true" />
          <div>
            <div className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Device Offline Storage
            </div>
            <div className="text-base font-bold text-slate-900 dark:text-slate-100 tabular-nums">
              {offlinePapers.length} {offlinePapers.length === 1 ? 'paper' : 'papers'} ·{' '}
              {formatBytes(totalOfflineBytes)}
            </div>
          </div>
        </div>
        <div className="text-xs text-slate-500 dark:text-slate-400">
          Available without internet connection
        </div>
      </div>

      {offlinePapers.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-[#131922]">
          <BookOpen className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
          <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-slate-100">
            No papers downloaded for offline reading
          </h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Tap Save Offline on any paper card to store its text and PDF inside your phone.
          </p>
          <button
            type="button"
            onClick={onExploreDiscover}
            className="mt-4 min-h-[44px] rounded-xl bg-slate-900 px-5 text-sm font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
          >
            Find Papers to Cache
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {offlinePapers.map((item) => {
            const isUpdating = Boolean(downloadingIds[item.id]);
            return (
              <article
                key={item.id}
                className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-[#131922]"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
                    <span className="font-semibold text-[#B31B1B] dark:text-red-400">
                      {item.paper.primaryCategory}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-code">{item.id}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{formatBytes(item.sizeBytes)}</span>
                    <span aria-hidden="true">·</span>
                    <span>
                      {item.sourceType === 'html-parsed' ? 'Full Sections' : 'Structured Abstract'}
                      {item.hasPdfBlob ? ' + PDF' : ''}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>Cached {formatPaperDate(item.cachedAt)}</span>
                  </div>

                  <h3 className="mt-1.5 text-base font-semibold text-slate-900 dark:text-slate-100">
                    <button
                      type="button"
                      onClick={() => onOpenPaper(item.paper)}
                      className="text-left hover:text-[#B31B1B] dark:hover:text-red-400 transition-colors"
                    >
                      {item.paper.title}
                    </button>
                  </h3>

                  <p className="mt-1 text-xs text-slate-600 dark:text-slate-400 truncate">
                    {item.paper.authors.join(', ')}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onOpenPaper(item.paper)}
                    className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
                  >
                    <BookOpen className="h-4 w-4" aria-hidden="true" />
                    <span>Read Offline</span>
                  </button>

                  {item.hasPdfBlob && (
                    <button
                      type="button"
                      onClick={() => {
                        void handleViewPdf(item.id);
                      }}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 text-xs font-medium text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0B0F14] dark:text-slate-100"
                    >
                      <FileText className="h-4 w-4" aria-hidden="true" />
                      <span>Save PDF</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isUpdating}
                    onClick={() => onRemoveOffline(item.id)}
                    aria-label={`Remove ${item.paper.title} from offline storage`}
                    className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 hover:bg-red-50 hover:text-red-700 dark:text-slate-400 dark:hover:bg-red-950/40 dark:hover:text-red-300"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
