import React, { useState } from 'react';
import { RefreshCw, Search, SlidersHorizontal, X } from 'lucide-react';
import type {
  ArxivPaper,
  ArxivSortBy,
  FeedMode,
  OfflinePaper,
  PaperBookmark,
} from '../types/arxiv';
import { ARXIV_CATEGORIES } from '../utils/arxivParser';
import { FieldSelectorModal } from './FieldSelectorModal';
import { PaperCard } from './PaperCard';

interface DiscoverViewProps {
  feedMode: FeedMode;
  onFeedModeChange: (mode: FeedMode) => void;
  announceFilter: 'all' | 'new' | 'cross' | 'replace';
  onAnnounceFilterChange: (val: 'all' | 'new' | 'cross' | 'replace') => void;
  query: string;
  onQueryChange: (val: string) => void;
  onSubmitSearch: (val?: string) => void;
  selectedFields: string[];
  onApplyFields: (fields: string[]) => void;
  onToggleQuickField: (code: string) => void;
  sortBy: ArxivSortBy;
  onSortByChange: (sort: ArxivSortBy) => void;
  papers: ArxivPaper[];
  totalResults: number;
  mailingDate: string | null;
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
  feedMode,
  onFeedModeChange,
  announceFilter,
  onAnnounceFilterChange,
  query,
  onQueryChange,
  onSubmitSearch,
  selectedFields,
  onApplyFields,
  onToggleQuickField,
  sortBy,
  onSortByChange,
  papers,
  totalResults,
  mailingDate,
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
  const [isFieldModalOpen, setIsFieldModalOpen] = useState(false);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitSearch();
  };

  const fieldsSummaryLabel =
    selectedFields.length === 0
      ? 'Fields: All'
      : selectedFields.length === 1
      ? `Field: ${selectedFields[0]}`
      : `Fields: ${selectedFields[0]} +${selectedFields.length - 1}`;

  const extraSelectedFields = selectedFields.filter(
    (code) => !ARXIV_CATEGORIES.some((c) => c.id === code)
  );

  return (
    <section aria-label="Discover arXiv papers" className="space-y-5">
      {/* Mode Switch + Search Header */}
      <div className="space-y-3">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:gap-4">
            <div>
              <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                {feedMode === 'mailing' ? 'New Mailing' : 'Archive Search'}
              </h2>
              <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
                {feedMode === 'mailing'
                  ? 'Daily newly announced, cross-listed, and replaced arXiv articles.'
                  : 'Search full arXiv history across every subject archive.'}
              </p>
            </div>

            <div
              role="tablist"
              aria-label="Feed mode"
              className="inline-flex rounded-xl border border-slate-200 bg-white p-1 dark:border-slate-800 dark:bg-[#131922] self-start shrink-0"
            >
              <button
                type="button"
                role="tab"
                aria-selected={feedMode === 'mailing'}
                onClick={() => onFeedModeChange('mailing')}
                className={`min-h-[38px] rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  feedMode === 'mailing'
                    ? 'bg-[#B31B1B] text-white'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                New Mailing
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={feedMode === 'archive'}
                onClick={() => onFeedModeChange('archive')}
                className={`min-h-[38px] rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  feedMode === 'archive'
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                Search Archive
              </button>
            </div>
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

        {/* All Fields Selector + Quick Category Strip + Sort / Announce Filter */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 min-w-0">
            <button
              type="button"
              onClick={() => setIsFieldModalOpen(true)}
              aria-label="Choose arXiv subject fields"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#B31B1B]/40 bg-[#B31B1B]/10 px-3 text-xs font-semibold text-[#B31B1B] transition-colors hover:bg-[#B31B1B]/15 dark:border-red-400/40 dark:bg-red-500/15 dark:text-red-300 whitespace-nowrap shrink-0"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{fieldsSummaryLabel}</span>
            </button>

            <div
              role="group"
              aria-label="Quick arXiv field filters"
              className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0"
            >
              <button
                type="button"
                onClick={() => onToggleQuickField('all')}
                aria-pressed={selectedFields.length === 0}
                className={`min-h-[40px] rounded-lg px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                  selectedFields.length === 0
                    ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                    : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#131922] dark:text-slate-300 dark:hover:bg-slate-800'
                }`}
              >
                All Fields
              </button>

              {extraSelectedFields.map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => onToggleQuickField(code)}
                  aria-pressed
                  className="min-h-[40px] rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white dark:bg-slate-100 dark:text-slate-900 whitespace-nowrap shrink-0"
                >
                  {code}
                </button>
              ))}

              {ARXIV_CATEGORIES.filter((cat) => cat.id !== 'all').map((cat) => {
                const active = selectedFields.includes(cat.id);
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onToggleQuickField(cat.id)}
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
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {feedMode === 'mailing' ? (
              <>
                <label htmlFor="mailing-type-select" className="text-xs font-medium text-slate-500 dark:text-slate-400">
                  Type
                </label>
                <select
                  id="mailing-type-select"
                  value={announceFilter}
                  onChange={(e) =>
                    onAnnounceFilterChange(e.target.value as 'all' | 'new' | 'cross' | 'replace')
                  }
                  className="min-h-[40px] rounded-lg border border-slate-200 bg-white px-3 text-xs font-medium text-slate-700 focus:border-[#B31B1B] focus:outline-none dark:border-slate-800 dark:bg-[#131922] dark:text-slate-200"
                >
                  <option value="all">All Mailing</option>
                  <option value="new">New Only</option>
                  <option value="cross">Cross-listed</option>
                  <option value="replace">Replaced</option>
                </select>
              </>
            ) : (
              <>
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
              </>
            )}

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
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span className="tabular-nums">
            Showing {papers.length} of {totalResults.toLocaleString()} papers
            {' · '}
            {feedMode === 'mailing'
              ? source === 'live'
                ? 'Daily arXiv Mailing'
                : 'Offline Mailing Archive'
              : source === 'live'
              ? 'Live arXiv Archive'
              : 'Cached Archive'}
            {mailingDate ? ` · ${mailingDate}` : ''}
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
            Try resetting fields to All Fields or switching between New Mailing and Search Archive.
          </p>
          <button
            type="button"
            onClick={() => {
              onApplyFields([]);
              onAnnounceFilterChange('all');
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

          {feedMode === 'archive' && papers.length < totalResults && (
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

      <FieldSelectorModal
        isOpen={isFieldModalOpen}
        selectedFields={selectedFields}
        onApply={onApplyFields}
        onClose={() => setIsFieldModalOpen(false)}
      />
    </section>
  );
};
