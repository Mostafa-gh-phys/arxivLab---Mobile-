import { useCallback, useEffect, useState } from 'react';
import type { ArxivCategory, ArxivPaper, ArxivSortBy } from '../types/arxiv';
import { SEED_PAPERS } from '../utils/arxivParser';

interface FeedState {
  papers: ArxivPaper[];
  totalResults: number;
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
  source: 'live' | 'offline-archive';
  notice: string | null;
}

export function useArxivFeed() {
  const [query, setQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [category, setCategory] = useState<ArxivCategory>('all');
  const [sortBy, setSortBy] = useState<ArxivSortBy>('submittedDate');
  const [state, setState] = useState<FeedState>({
    papers: [],
    totalResults: 0,
    loading: true,
    loadingMore: false,
    error: null,
    source: 'live',
    notice: null,
  });

  const fetchFeed = useCallback(
    async (opts: {
      search: string;
      cat: ArxivCategory;
      sort: ArxivSortBy;
      start: number;
      append: boolean;
    }) => {
      setState((prev) => ({
        ...prev,
        loading: !opts.append,
        loadingMore: opts.append,
        error: null,
      }));

      try {
        const params = new URLSearchParams({
          query: opts.search,
          category: opts.cat,
          sortBy: opts.sort,
          sortOrder: 'descending',
          start: String(opts.start),
          maxResults: '18',
        });

        const res = await fetch(`/api/arxiv?${params.toString()}`);
        if (!res.ok) {
          throw new Error(`Request failed (${res.status})`);
        }
        const data = (await res.json()) as {
          papers: ArxivPaper[];
          totalResults: number;
          source: 'live' | 'offline-archive';
          notice?: string;
        };

        setState((prev) => ({
          papers: opts.append ? [...prev.papers, ...data.papers] : data.papers,
          totalResults: data.totalResults,
          loading: false,
          loadingMore: false,
          error: null,
          source: data.source,
          notice: data.notice || null,
        }));
      } catch {
        const q = opts.search.trim().toLowerCase();
        const filtered = SEED_PAPERS.filter((paper) => {
          if (opts.cat !== 'all') {
            if (paper.primaryCategory !== opts.cat && !paper.categories.includes(opts.cat)) {
              return false;
            }
          }
          if (q) {
            const hay = `${paper.title} ${paper.summary} ${paper.authors.join(' ')} ${paper.id}`.toLowerCase();
            return q.split(/\s+/).every((t) => hay.includes(t));
          }
          return true;
        });

        setState({
          papers: filtered,
          totalResults: filtered.length,
          loading: false,
          loadingMore: false,
          error: null,
          source: 'offline-archive',
          notice: 'Offline mode: showing cached archive papers.',
        });
      }
    },
    []
  );

  useEffect(() => {
    void fetchFeed({
      search: submittedQuery,
      cat: category,
      sort: sortBy,
      start: 0,
      append: false,
    });
  }, [submittedQuery, category, sortBy, fetchFeed]);

  const submitSearch = useCallback(
    (nextQuery?: string) => {
      const value = nextQuery !== undefined ? nextQuery : query;
      setQuery(value);
      setSubmittedQuery(value);
    },
    [query]
  );

  const refresh = useCallback(() => {
    void fetchFeed({
      search: submittedQuery,
      cat: category,
      sort: sortBy,
      start: 0,
      append: false,
    });
  }, [fetchFeed, submittedQuery, category, sortBy]);

  const loadMore = useCallback(() => {
    if (state.loadingMore || state.papers.length >= state.totalResults) return;
    void fetchFeed({
      search: submittedQuery,
      cat: category,
      sort: sortBy,
      start: state.papers.length,
      append: true,
    });
  }, [fetchFeed, submittedQuery, category, sortBy, state.loadingMore, state.papers.length, state.totalResults]);

  return {
    query,
    setQuery,
    submittedQuery,
    category,
    setCategory,
    sortBy,
    setSortBy,
    papers: state.papers,
    totalResults: state.totalResults,
    loading: state.loading,
    loadingMore: state.loadingMore,
    error: state.error,
    source: state.source,
    notice: state.notice,
    submitSearch,
    refresh,
    loadMore,
  };
}
