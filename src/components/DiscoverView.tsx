import React from 'react';
import { RefreshCw, Search, X } from 'lucide-react';
import type {
  ArxivCategory,
  ArxivPaper,
  ArxivSortBy,
  OfflinePaper,
  PaperBookmark,
} from '../types/arxiv';
import { ARXIV_CATEGORIES } from '../utils/arxivParser';
import { PaperCard } from './PaperCard';

interface DiscoverViewProps {
  query: string;
  onQueryChange: (val: string) => void;
  onSubmitSearch: (val?: string) => void;
  category: ArxivCategory;
  onCategoryChange: (cat: ArxivCategory) => void;
  sortBy: ArxivSortBy;
  onSortByChange: (sort: ArxivSortBy) => void;
  papers: ArxivPaper[];
  totalResults: number;
  loading: boolean;
  loadingMore: boolean;
  source: 'live' | 'offline-archive';
  notice: string | null;
  onRefresh: () => void;
  onLoadMore: () => void;
  bookmarkMap: Map<string, PaperBookmark>;
  offlineMap: Map<string, OfflinePaper>;
  downloadingIds: Record<string, boolean>;
  onOpenPaper: (paper: ArxivPaper) => void;
  onToggleBookmark: (paper: ArxivPaper) => void;
  onSaveOffline: (paper: ArxivPaper) => void;
}

export const DiscoverView: React.FC<DiscoverViewProps> = ({
  query,
  onQueryChange,
  onSubmitSearch,
  category,
  onCategoryChange,
  sortBy,
  onSortByChange,
  papers,
  totalResults,
  loading,
  loadingMore,
  source,
  notice,
  onRefresh,
  onLoadMore,
  bookmarkMap,
  offlineMap,
  downloadingIds,
  onOpenPaper,
  onToggleBookmark,
  onSaveOffline,
}) => {
  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitSearch();
  };

  return (
    <section aria-label="Discover arXiv papers" className="space-y-5">
      {/* Search & Controls Header */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Research Feed
            </h2>
            <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
              Search live arXiv preprints, bookmark to collections, and cache for offline reading.
            </p>
          </div>

          <form
            onSubmit={handleFormSubmit}
            className="flex w-full items-center gap-2 lg:max-w-lg"
            role="search"
          >
            <label htmlFor="arxiv-search-input" className="sr-only">
              Search arXiv papers by title, keyword, author, or ID
            </label>
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                id="arxiv-search-input"
                type="search"
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
                placeholder="Search papers, authors, or ID..."
                className="h-11 w-full rounded-xl border border-slate-300 bg-white pl-10 pr-10 text-sm text-slate-900 placeholder:text-slate-400 focus:border-[#B31B1B] focus:outline-none dark:border-slate-700 dark:bg-[#131922] dark:text-slate-100 dark:focus:border-red-400"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => onSubmitSearch('')}
                  aria-label="Clear search query"
                  className="absolute right-1 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-[#B31B1B] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#991B1B] whitespace-nowrap shrink-0"
            >
              Search
            </button>
          </form>
        </div>

        {/* Category Filter Strip + Sort */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div
            role="group"
            aria-label="Filter by arXiv category"
            className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0"
          >
            {ARXIV_CATEGORIES.map((cat) => {
              const active = category === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => onCategoryChange(cat.id)}
                  aria-pressed={active}
                  className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                      : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#131922] dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <label htmlFor="arxiv-sort-select" className="text-xs font-medium text-slate-500 dark:text-slate-400">
              Sort
            </label>
            <select
              id="arxiv-sort-select"
              value={sortBy}
              onChange={(e) => onSortByChange(e.target.value as ArxivSortBy)}
              className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-[#B31B1B] focus:outline-none dark:border-slate-800 dark:bg-[#131922] dark:text-slate-200"
            >
              <option value="submittedDate">Newest Submitted</option>
              <option value="lastUpdatedDate">Recently Updated</option>
              <option value="relevance">Relevance</option>
            </select>

            <button
              type="button"
              onClick={onRefresh}
              aria-label="Refresh arXiv feed"
              className="flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#131922] dark:text-slate-300 dark:hover:bg-slate-800"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
        </div>

        {/* Feed source notice */}
        {notice && (
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/30 dark:text-amber-200">
            {notice}
          </div>
        )}
      </div>

      {/* Results count */}
      {!loading && (
        <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
          <span className="tabular-nums">
            Showing {papers.length} of {totalResults.toLocaleString()} papers
            {' · '}
            {source === 'live' ? 'Live arXiv Feed' : 'Cached Archive'}
          </span>
        </div>
      )}

      {/* Loading skeletons */}
      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {Array.from({ length: 6 }).map((_, idx) => (
            <div
              key={idx}
              className="h-60 animate-pulse rounded-2xl border border-slate-200 bg-white p-5 dark:border-slate-800 dark:bg-[#131922]"
            >
              <div className="h-3 w-40 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="mt-3 h-5 w-4/5 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="mt-2 h-4 w-1/2 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="mt-5 space-y-2">
                <div className="h-3 w-full rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-3 w-11/12 rounded bg-slate-200 dark:bg-slate-800" />
                <div className="h-3 w-3/4 rounded bg-slate-200 dark:bg-slate-800" />
              </div>
            </div>
          ))}
        </div>
      ) : papers.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-[#131922]">
          <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
            No matching papers found
          </h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Try clearing filters or searching with broader keywords.
          </p>
          <button
            type="button"
            onClick={() => {
              onCategoryChange('all');
              onSubmitSearch('');
            }}
            className="mt-4 min-h-[44px] rounded-xl bg-slate-900 px-4 text-sm font-medium text-white hover:bg-slate-800 dark:bg-slate-100 dark:text-slate-900"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
            {papers.map((paper) => (
              <PaperCard
                key={paper.id}
                paper={paper}
                isBookmarked={bookmarkMap.has(paper.id)}
                isOfflineCached={offlineMap.has(paper.id)}
                isDownloadingOffline={Boolean(downloadingIds[paper.id])}
                isRead={bookmarkMap.get(paper.id)?.isRead}
                onOpenPaper={onOpenPaper}
                onToggleBookmark={onToggleBookmark}
                onSaveOffline={onSaveOffline}
              />
            ))}
          </div>

          {papers.length < totalResults && (
            <div className="flex justify-center pt-2">
              <button
                type="button"
                onClick={onLoadMore}
                disabled={loadingMore}
                className="min-h-[44px] rounded-xl border border-slate-300 bg-white px-6 text-sm font-semibold text-slate-800 transition-colors hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-[#131922] dark:text-slate-100 dark:hover:bg-slate-800"
              >
                {loadingMore ? 'Loading more papers...' : 'Load More Papers'}
              </button>
            </div>
          )}
        </>
      )}
    </section>
  );
};
