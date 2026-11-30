import React from 'react';
import { Bookmark, Check, Download, FileText, Loader2 } from 'lucide-react';
import type { ArxivPaper } from '../types/arxiv';
import { estimateReadingMinutes, formatAnnounceLabel, formatPaperDate } from '../utils/arxivParser';

interface PaperCardProps {
  paper: ArxivPaper;
  isBookmarked: boolean;
  isOfflineCached: boolean;
  isDownloadingOffline: boolean;
  isRead?: boolean;
  onOpenPaper: (paper: ArxivPaper) => void;
  onToggleBookmark: (paper: ArxivPaper) => void;
  onSaveOffline: (paper: ArxivPaper) => void;
  footerExtra?: React.ReactNode;
}

export const PaperCard: React.FC<PaperCardProps> = ({
  paper,
  isBookmarked,
  isOfflineCached,
  isDownloadingOffline,
  isRead = false,
  onOpenPaper,
  onToggleBookmark,
  onSaveOffline,
  footerExtra,
}) => {
  const readMinutes = estimateReadingMinutes(paper.summary);
  const announceLabel = formatAnnounceLabel(paper.announceType);
  const formattedAuthors =
    paper.authors.length > 3
      ? `${paper.authors.slice(0, 3).join(', ')} +${paper.authors.length - 3}`
      : paper.authors.join(', ');

  return (
    <article className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 transition-colors hover:border-slate-300 dark:border-slate-800 dark:bg-[#131922] dark:hover:border-slate-700">
      <div>
        {/* Clean unboxed metadata line */}
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
          <span className="font-semibold text-[#B31B1B] dark:text-red-400">
            {paper.primaryCategory}
          </span>
          {announceLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-slate-700 dark:text-slate-300">
                {announceLabel}
              </span>
            </>
          )}
          <span aria-hidden="true">·</span>
          <span>{formatPaperDate(paper.published)}</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums">{readMinutes} min read</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-code text-[11px]">{paper.id}</span>
          {isRead && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-emerald-700 dark:text-emerald-400">Read</span>
            </>
          )}
        </div>

        {/* Title button */}
        <h3 className="mt-2 text-base sm:text-lg font-semibold leading-snug text-slate-900 dark:text-slate-100">
          <button
            type="button"
            onClick={() => onOpenPaper(paper)}
            className="text-left hover:text-[#B31B1B] dark:hover:text-red-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#B31B1B] transition-colors"
          >
            {paper.title}
          </button>
        </h3>

        <p className="mt-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 truncate">
          {formattedAuthors}
        </p>

        <p className="font-serif-prose mt-3 line-clamp-3 text-sm leading-relaxed text-slate-700 dark:text-slate-300">
          {paper.summary}
        </p>
      </div>

      <div className="mt-4 pt-3 border-t border-slate-100 dark:border-slate-800/80 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => onToggleBookmark(paper)}
            aria-label={
              isBookmarked ? `Remove bookmark for ${paper.title}` : `Bookmark ${paper.title}`
            }
            aria-pressed={isBookmarked}
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              isBookmarked
                ? 'bg-[#B31B1B]/10 text-[#B31B1B] dark:bg-red-500/15 dark:text-red-300'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            <Bookmark
              className={`h-4 w-4 ${isBookmarked ? 'fill-current' : ''}`}
              aria-hidden="true"
            />
            <span>{isBookmarked ? 'Saved' : 'Bookmark'}</span>
          </button>

          <button
            type="button"
            onClick={() => onSaveOffline(paper)}
            disabled={isDownloadingOffline}
            aria-label={
              isOfflineCached
                ? `${paper.title} saved for offline reading`
                : `Save ${paper.title} for offline reading`
            }
            className={`inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-3 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              isOfflineCached
                ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {isDownloadingOffline ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : isOfflineCached ? (
              <Check className="h-4 w-4" aria-hidden="true" />
            ) : (
              <Download className="h-4 w-4" aria-hidden="true" />
            )}
            <span>
              {isDownloadingOffline
                ? 'Caching...'
                : isOfflineCached
                ? 'Offline'
                : 'Save Offline'}
            </span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => onOpenPaper(paper)}
          aria-label={`Read ${paper.title}`}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-xs font-semibold text-white transition-colors hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900 dark:hover:bg-slate-200 whitespace-nowrap shrink-0"
        >
          <FileText className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Read</span>
        </button>
      </div>

      {footerExtra && <div className="mt-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">{footerExtra}</div>}
    </article>
  );
};
