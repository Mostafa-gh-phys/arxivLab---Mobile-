import type { AnnounceType, ArxivCategory, ArxivPaper, ArxivSortBy } from '../types/arxiv';
import {
  buildArxivApiUrl,
  extractArxivHtmlSections,
  parseArxivAtomFeed,
  parseArxivRssMailing,
  SEED_PAPERS,
} from './arxivParser';
import { ALL_ARCHIVE_RSS_CODES } from './arxivTaxonomy';

export interface MailingFeedResponse {
  papers: ArxivPaper[];
  totalResults: number;
  mailingDate: string | null;
  source: 'live' | 'offline-archive';
  notice?: string;
}

export interface SearchFeedResponse {
  papers: ArxivPaper[];
  totalResults: number;
  source: 'live' | 'offline-archive';
  notice?: string;
}

export function isNativeCapacitor(): boolean {
  if (typeof window === 'undefined') return false;
  const cap = (window as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor;
  try {
    return Boolean(cap?.isNativePlatform?.());
  } catch {
    return false;
  }
}

export function filterOfflinePapers(opts: {
  query?: string;
  fields?: string[];
  category?: ArxivCategory;
  author?: string;
  announceType?: 'all' | 'new' | 'cross' | 'replace';
}): ArxivPaper[] {
  const q = (opts.query || '').trim().toLowerCase();
  const a = (opts.author || '').trim().toLowerCase();
  const fields = opts.fields || [];
  const category = opts.category && opts.category !== 'all' ? opts.category : null;

  return SEED_PAPERS.filter((paper) => {
    if (fields.length > 0) {
      const matchesField = fields.some(
        (f) => paper.primaryCategory === f || paper.categories.includes(f)
      );
      if (!matchesField) return false;
    } else if (category) {
      const hasCat = paper.primaryCategory === category || paper.categories.includes(category);
      if (!hasCat) return false;
    }

    if (opts.announceType && opts.announceType !== 'all') {
      if (opts.announceType === 'replace') {
        if (paper.announceType !== 'replace' && paper.announceType !== 'replace-cross') {
          return false;
        }
      } else if (paper.announceType !== (opts.announceType as AnnounceType)) {
        return false;
      }
    }

    if (a) {
      const hasAuthor = paper.authors.some((name) => name.toLowerCase().includes(a));
      if (!hasAuthor) return false;
    }

    if (q) {
      const hay = `${paper.title} ${paper.summary} ${paper.authors.join(' ')} ${paper.id}`.toLowerCase();
      return q.split(/\s+/).every((t) => hay.includes(t));
    }

    return true;
  });
}

async function fetchDirectMailing(opts: {
  fields: string[];
  query: string;
  announceType: 'all' | 'new' | 'cross' | 'replace';
}): Promise<MailingFeedResponse> {
  const rssTargets = opts.fields.length > 0 ? opts.fields.slice(0, 12) : ALL_ARCHIVE_RSS_CODES;
  const rssUrl = `https://rss.arxiv.org/rss/${rssTargets.join('+')}`;

  const upstream = await fetch(rssUrl, {
    headers: {
      Accept: 'application/rss+xml, application/xml, text/xml',
    },
  });
  if (!upstream.ok) {
    throw new Error(`arXiv RSS responded with ${upstream.status}`);
  }

  const xml = await upstream.text();
  const parsed = parseArxivRssMailing(xml);
  let papers = parsed.papers;

  if (papers.length === 0) {
    const fallbackUrl = buildArxivApiUrl({
      fields: opts.fields.length > 0 ? opts.fields : undefined,
      maxResults: 30,
      sortBy: 'submittedDate',
      sortOrder: 'descending',
    });
    const atomRes = await fetch(fallbackUrl);
    if (atomRes.ok) {
      const atomXml = await atomRes.text();
      papers = parseArxivAtomFeed(atomXml).papers.map((p) => ({
        ...p,
        announceType: 'new',
      }));
    }
  }

  if (opts.announceType !== 'all') {
    papers = papers.filter((p) =>
      opts.announceType === 'replace'
        ? p.announceType === 'replace' || p.announceType === 'replace-cross'
        : p.announceType === opts.announceType
    );
  }

  const trimmedQuery = opts.query.trim().toLowerCase();
  if (trimmedQuery) {
    const terms = trimmedQuery.split(/\s+/).filter(Boolean);
    papers = papers.filter((p) => {
      const hay = `${p.title} ${p.summary} ${p.authors.join(' ')} ${p.id}`.toLowerCase();
      return terms.every((t) => hay.includes(t));
    });
  }

  return {
    papers: papers.slice(0, 60),
    totalResults: papers.length,
    mailingDate: parsed.mailingDate,
    source: 'live',
  };
}

async function fetchDirectSearch(opts: {
  query?: string;
  category?: ArxivCategory;
  fields?: string[];
  author?: string;
  sortBy?: ArxivSortBy;
  sortOrder?: 'ascending' | 'descending';
  start?: number;
  maxResults?: number;
}): Promise<SearchFeedResponse> {
  const apiUrl = buildArxivApiUrl(opts);
  const upstream = await fetch(apiUrl, {
    headers: {
      Accept: 'application/atom+xml, application/xml, text/xml',
    },
  });
  if (!upstream.ok) {
    throw new Error(`arXiv API responded with ${upstream.status}`);
  }
  const xml = await upstream.text();
  const parsed = parseArxivAtomFeed(xml);
  return {
    papers: parsed.papers,
    totalResults: parsed.totalResults,
    source: 'live',
  };
}

export async function fetchArxivMailing(opts: {
  fields: string[];
  query: string;
  announceType: 'all' | 'new' | 'cross' | 'replace';
}): Promise<MailingFeedResponse> {
  if (!isNativeCapacitor()) {
    try {
      const params = new URLSearchParams({
        fields: opts.fields.join(','),
        query: opts.query,
        announceType: opts.announceType,
      });
      const res = await fetch(`/api/arxiv/mailing?${params.toString()}`);
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        return (await res.json()) as MailingFeedResponse;
      }
    } catch {
      // Fallback below
    }
  } else {
    try {
      return await fetchDirectMailing(opts);
    } catch {
      // Offline fallback below
    }
  }

  const fallback = filterOfflinePapers({
    fields: opts.fields,
    query: opts.query,
    announceType: opts.announceType,
  });
  return {
    papers: fallback,
    totalResults: fallback.length,
    mailingDate: null,
    source: 'offline-archive',
    notice: 'Offline mode: showing cached archive papers.',
  };
}

export async function fetchArxivSearch(opts: {
  query?: string;
  category?: ArxivCategory;
  fields?: string[];
  author?: string;
  sortBy?: ArxivSortBy;
  sortOrder?: 'ascending' | 'descending';
  start?: number;
  maxResults?: number;
}): Promise<SearchFeedResponse> {
  if (!isNativeCapacitor()) {
    try {
      const params = new URLSearchParams({
        query: opts.query || '',
        fields: (opts.fields || []).join(','),
        category: opts.category || ((opts.fields || []).length === 1 ? opts.fields![0] : 'all'),
        author: opts.author || '',
        sortBy: opts.sortBy || 'submittedDate',
        sortOrder: opts.sortOrder || 'descending',
        start: String(opts.start ?? 0),
        maxResults: String(opts.maxResults ?? 18),
      });
      const res = await fetch(`/api/arxiv?${params.toString()}`);
      const contentType = res.headers.get('content-type') || '';
      if (res.ok && contentType.includes('application/json')) {
        return (await res.json()) as SearchFeedResponse;
      }
    } catch {
      // Fallback below
    }
  } else {
    try {
      return await fetchDirectSearch(opts);
    } catch {
      // Offline fallback below
    }
  }

  const fallback = filterOfflinePapers({
    query: opts.query,
    fields: opts.fields,
    category: opts.category,
    author: opts.author,
  });
  return {
    papers: fallback,
    totalResults: fallback.length,
    source: 'offline-archive',
    notice: 'Offline mode: showing cached archive papers.',
  };
}

export async function fetchArxivHtmlSections(
  paperId: string
): Promise<Array<{ heading: string; body: string }> | null> {
  if (!isNativeCapacitor()) {
    try {
      const htmlRes = await fetch(`/api/arxiv/html/${encodeURIComponent(paperId)}`);
      if (htmlRes.ok) {
        const htmlData = (await htmlRes.json()) as {
          sections: Array<{ heading: string; body: string }> | null;
        };
        return htmlData.sections;
      }
    } catch {
      return null;
    }
    return null;
  }

  try {
    const upstream = await fetch(`https://arxiv.org/html/${encodeURIComponent(paperId)}`);
    if (!upstream.ok) return null;
    const html = await upstream.text();
    const sections = extractArxivHtmlSections(html);
    return sections.length > 0 ? sections : null;
  } catch {
    return null;
  }
}

export async function fetchArxivPdfBlob(paperId: string): Promise<Blob | null> {
  const url = isNativeCapacitor()
    ? `https://arxiv.org/pdf/${encodeURIComponent(paperId)}.pdf`
    : `/api/arxiv/pdf/${encodeURIComponent(paperId)}`;

  try {
    const pdfRes = await fetch(url);
    const contentType = pdfRes.headers.get('content-type') || '';
    if (pdfRes.ok && (contentType.includes('pdf') || isNativeCapacitor())) {
      const blob = await pdfRes.blob();
      return blob.size > 0 ? blob : null;
    }
  } catch {
    return null;
  }
  return null;
}

export function getPdfDownloadHref(paper: ArxivPaper): string {
  if (isNativeCapacitor()) {
    return paper.pdfUrl || `https://arxiv.org/pdf/${encodeURIComponent(paper.id)}.pdf`;
  }
  return `/api/arxiv/pdf/${encodeURIComponent(paper.id)}`;
}
