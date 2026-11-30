import { useCallback, useEffect, useState } from 'react';
import type {
  AnnounceType,
  ArxivPaper,
  ArxivSortBy,
  FeedMode,
} from '../types/arxiv';
import { SEED_PAPERS } from '../utils/arxivParser';

const SELECTED_FIELDS_KEY = 'arxivlab_selected_fields_v1';

function loadSavedFields(): string[] {
  try {
    const raw = localStorage.getItem(SELECTED_FIELDS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x) => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

interface FeedState {
  papers: ArxivPaper[];
  totalResults: number;
  mailingDate: string | null;
  loading: boolean;
  loadingMore: boolean;
  error: string | null;
  source: 'live' | 'offline-archive';
  notice: string | null;
}

export function useArxivFeed() {
  const [feedMode, setFeedMode] = useState<FeedMode>('mailing');
  const [announceFilter, setAnnounceFilter] = useState<'all' | 'new' | 'cross' | 'replace'>('all');
  const [query, setQuery] = useState('');
  const [submittedQuery, setSubmittedQuery] = useState('');
  const [selectedFields, setSelectedFieldsState] = useState<string[]>(() => loadSavedFields());
  const [sortBy, setSortBy] = useState<ArxivSortBy>('submittedDate');
  const [state, setState] = useState<FeedState>({
    papers: [],
    totalResults: 0,
    mailingDate: null,
    loading: true,
    loadingMore: false,
    error: null,
    source: 'live',
    notice: null,
  });

  const setSelectedFields = useCallback((next: string[]) => {
    const cleaned = Array.from(new Set(next.map((f) => f.trim()).filter(Boolean)));
    setSelectedFieldsState(cleaned);
    try {
      localStorage.setItem(SELECTED_FIELDS_KEY, JSON.stringify(cleaned));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const toggleSingleQuickField = useCallback(
    (code: string) => {
      if (code === 'all') {
        setSelectedFields([]);
        return;
      }
      if (selectedFields.length === 1 && selectedFields[0] === code) {
        setSelectedFields([]);
      } else {
        setSelectedFields([code]);
      }
    },
    [selectedFields, setSelectedFields]
  );

  const fetchFeed = useCallback(
    async (opts: {
      mode: FeedMode;
      announce: 'all' | 'new' | 'cross' | 'replace';
      search: string;
      fields: string[];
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
        if (opts.mode === 'mailing') {
          const params = new URLSearchParams({
            fields: opts.fields.join(','),
            query: opts.search,
            announceType: opts.announce,
          });
          const res = await fetch(`/api/arxiv/mailing?${params.toString()}`);
          if (!res.ok) throw new Error(`Mailing request failed (${res.status})`);
          const data = (await res.json()) as {
            papers: ArxivPaper[];
            totalResults: number;
            mailingDate: string | null;
            source: 'live' | 'offline-archive';
            notice?: string;
          };

          setState({
            papers: data.papers,
            totalResults: data.totalResults,
            mailingDate: data.mailingDate,
            loading: false,
            loadingMore: false,
            error: null,
            source: data.source,
            notice: data.notice || null,
          });
          return;
        }

        const params = new URLSearchParams({
          query: opts.search,
          fields: opts.fields.join(','),
          category: opts.fields.length === 1 ? opts.fields[0] : 'all',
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
          mailingDate: null,
          loading: false,
          loadingMore: false,
          error: null,
          source: data.source,
          notice: data.notice || null,
        }));
      } catch {
        const q = opts.search.trim().toLowerCase();
        const filtered = SEED_PAPERS.filter((paper) => {
          if (opts.fields.length > 0) {
            const matchesField = opts.fields.some(
              (f) => paper.primaryCategory === f || paper.categories.includes(f)
            );
            if (!matchesField) return false;
          }
          if (opts.mode === 'mailing' && opts.announce !== 'all') {
            if (paper.announceType !== (opts.announce as AnnounceType)) return false;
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
          mailingDate: null,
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
      mode: feedMode,
      announce: announceFilter,
      search: submittedQuery,
      fields: selectedFields,
      sort: sortBy,
      start: 0,
      append: false,
    });
  }, [feedMode, announceFilter, submittedQuery, selectedFields, sortBy, fetchFeed]);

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
      mode: feedMode,
      announce: announceFilter,
      search: submittedQuery,
      fields: selectedFields,
      sort: sortBy,
      start: 0,
      append: false,
    });
  }, [fetchFeed, feedMode, announceFilter, submittedQuery, selectedFields, sortBy]);

  const loadMore = useCallback(() => {
    if (feedMode !== 'archive' || state.loadingMore || state.papers.length >= state.totalResults) {
      return;
    }
    void fetchFeed({
      mode: feedMode,
      announce: announceFilter,
      search: submittedQuery,
      fields: selectedFields,
      sort: sortBy,
      start: state.papers.length,
      append: true,
    });
  }, [
    fetchFeed,
    feedMode,
    announceFilter,
    submittedQuery,
    selectedFields,
    sortBy,
    state.loadingMore,
    state.papers.length,
    state.totalResults,
  ]);

  return {
    feedMode,
    setFeedMode,
    announceFilter,
    setAnnounceFilter,
    query,
    setQuery,
    submittedQuery,
    selectedFields,
    setSelectedFields,
    toggleSingleQuickField,
    sortBy,
    setSortBy,
    papers: state.papers,
    totalResults: state.totalResults,
    mailingDate: state.mailingDate,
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
