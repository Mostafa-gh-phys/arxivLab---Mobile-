import type { ArxivCategory, ArxivPaper, ArxivSortBy } from '../types/arxiv';

export const ARXIV_CATEGORIES: Array<{ id: ArxivCategory; label: string; description: string }> = [
  { id: 'all', label: 'All Fields', description: 'Cross-disciplinary arXiv feed' },
  { id: 'cs.AI', label: 'cs.AI', description: 'Artificial Intelligence' },
  { id: 'cs.LG', label: 'cs.LG', description: 'Machine Learning' },
  { id: 'cs.CL', label: 'cs.CL', description: 'Computation & Language' },
  { id: 'cs.CV', label: 'cs.CV', description: 'Computer Vision' },
  { id: 'cs.RO', label: 'cs.RO', description: 'Robotics' },
  { id: 'stat.ML', label: 'stat.ML', description: 'Statistical ML' },
  { id: 'quant-ph', label: 'quant-ph', description: 'Quantum Physics' },
  { id: 'math.OC', label: 'math.OC', description: 'Optimization & Control' },
];

export function decodeXmlEntities(text: string): string {
  return text
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, num) => String.fromCharCode(Number(num)))
    .replace(/\s+/g, ' ')
    .trim();
}

export function extractTagValue(xml: string, tag: string): string {
  const regex = new RegExp(`<${tag}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tag}>`, 'i');
  const match = regex.exec(xml);
  return match ? decodeXmlEntities(match[1]) : '';
}

export function extractArxivId(rawIdUrl: string): { id: string; version: string } {
  const cleaned = rawIdUrl.trim().replace(/^https?:\/\/arxiv\.org\/abs\//i, '');
  const versionMatch = /^(.*?)(v\d+)$/i.exec(cleaned);
  if (versionMatch) {
    return { id: versionMatch[1], version: versionMatch[2] };
  }
  return { id: cleaned, version: 'v1' };
}

export function parseArxivAtomFeed(xml: string): {
  papers: ArxivPaper[];
  totalResults: number;
} {
  const totalStr = extractTagValue(xml, 'opensearch:totalResults');
  const totalResults = totalStr ? Number.parseInt(totalStr, 10) || 0 : 0;

  const entryMatches = xml.match(/<entry>([\s\S]*?)<\/entry>/gi) || [];
  const papers: ArxivPaper[] = [];

  for (const entryXml of entryMatches) {
    const rawId = extractTagValue(entryXml, 'id');
    if (!rawId) continue;

    const { id, version } = extractArxivId(rawId);
    const title = extractTagValue(entryXml, 'title');
    const summary = extractTagValue(entryXml, 'summary');
    const published = extractTagValue(entryXml, 'published');
    const updated = extractTagValue(entryXml, 'updated') || published;
    const comment = extractTagValue(entryXml, 'arxiv:comment') || undefined;
    const doi = extractTagValue(entryXml, 'arxiv:doi') || undefined;
    const journalRef = extractTagValue(entryXml, 'arxiv:journal_ref') || undefined;

    const authorMatches = entryXml.match(/<author>([\s\S]*?)<\/author>/gi) || [];
    const authors = authorMatches
      .map((authorBlock) => extractTagValue(authorBlock, 'name'))
      .filter(Boolean);

    const categoryMatches = [...entryXml.matchAll(/<category[^>]*term="([^"]+)"[^>]*\/?>/gi)];
    const categories = Array.from(new Set(categoryMatches.map((m) => m[1]).filter(Boolean)));

    const primaryCatMatch = /<arxiv:primary_category[^>]*term="([^"]+)"/i.exec(entryXml);
    const primaryCategory = primaryCatMatch?.[1] || categories[0] || 'cs.AI';

    let pdfUrl = `https://arxiv.org/pdf/${id}.pdf`;
    const linkMatches = [...entryXml.matchAll(/<link\s+([^>]+)\/?>/gi)];
    for (const linkMatch of linkMatches) {
      const attrs = linkMatch[1];
      const titlePdf = /title="pdf"/i.test(attrs) || /type="application\/pdf"/i.test(attrs);
      const hrefMatch = /href="([^"]+)"/i.exec(attrs);
      if (titlePdf && hrefMatch?.[1]) {
        pdfUrl = hrefMatch[1].replace(/^http:\/\//i, 'https://');
      }
    }

    papers.push({
      id,
      version,
      title,
      summary,
      authors: authors.length > 0 ? authors : ['Unknown Author'],
      primaryCategory,
      categories: categories.length > 0 ? categories : [primaryCategory],
      published,
      updated,
      pdfUrl,
      absUrl: `https://arxiv.org/abs/${id}`,
      comment,
      doi,
      journalRef,
    });
  }

  return {
    papers,
    totalResults: totalResults || papers.length,
  };
}

export function buildArxivQuery(options: {
  query?: string;
  category?: ArxivCategory;
  author?: string;
}): string {
  const clauses: string[] = [];
  const trimmedQuery = (options.query || '').trim();
  const trimmedAuthor = (options.author || '').trim();
  const category = options.category && options.category !== 'all' ? options.category : null;

  if (category) {
    clauses.push(`cat:${category}`);
  }

  if (trimmedAuthor) {
    const safeAuthor = trimmedAuthor.replace(/"/g, '');
    clauses.push(`au:"${safeAuthor}"`);
  }

  if (trimmedQuery) {
    // Support explicit field queries like ti:, au:, cat:, or plain keyword terms
    if (/\b(ti|au|abs|cat|all):/i.test(trimmedQuery)) {
      clauses.push(`(${trimmedQuery})`);
    } else {
      const terms = trimmedQuery
        .split(/\s+/)
        .filter(Boolean)
        .map((t) => `all:${t.replace(/["()]/g, '')}`);
      if (terms.length > 0) {
        clauses.push(`(${terms.join(' AND ')})`);
      }
    }
  }

  if (clauses.length === 0) {
    return 'cat:cs.AI OR cat:cs.LG OR cat:cs.CL';
  }

  return clauses.join(' AND ');
}

export function buildArxivApiUrl(params: {
  query?: string;
  category?: ArxivCategory;
  author?: string;
  start?: number;
  maxResults?: number;
  sortBy?: ArxivSortBy;
  sortOrder?: 'ascending' | 'descending';
}): string {
  const searchQuery = buildArxivQuery({
    query: params.query,
    category: params.category,
    author: params.author,
  });

  const url = new URL('https://export.arxiv.org/api/query');
  url.searchParams.set('search_query', searchQuery);
  url.searchParams.set('start', String(Math.max(0, params.start ?? 0)));
  url.searchParams.set('max_results', String(Math.min(50, Math.max(1, params.maxResults ?? 20))));
  url.searchParams.set('sortBy', params.sortBy ?? 'submittedDate');
  url.searchParams.set('sortOrder', params.sortOrder ?? 'descending');
  return url.toString();
}

export function formatBibTeX(paper: ArxivPaper): string {
  const firstAuthor = paper.authors[0] || 'unknown';
  const lastName = firstAuthor.split(/\s+/).pop()?.toLowerCase().replace(/[^a-z0-9]/g, '') || 'author';
  const year = paper.published ? new Date(paper.published).getUTCFullYear() : 2026;
  const firstWord =
    paper.title
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, '')
      .split(/\s+/)
      .find((w) => w.length > 3) || 'paper';

  const citationKey = `${lastName}${year}${firstWord}`;
  const authorLine = paper.authors.join(' and ');

  return `@article{${citationKey},
  title={${paper.title}},
  author={${authorLine}},
  journal={arXiv preprint arXiv:${paper.id}},
  year={${year}},
  eprint={${paper.id}},
  archivePrefix={arXiv},
  primaryClass={${paper.primaryCategory}}
}`;
}

export function estimateReadingMinutes(text: string): number {
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  return Math.max(2, Math.ceil(words / 180) + 4);
}

export function formatPaperDate(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return 'Recent';
  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function buildStructuredOfflineSections(paper: ArxivPaper): Array<{ heading: string; body: string }> {
  const sentences = paper.summary
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const midpoint = Math.max(1, Math.ceil(sentences.length / 2));
  const lead = sentences.slice(0, midpoint).join(' ');
  const findings = sentences.slice(midpoint).join(' ');

  const sections: Array<{ heading: string; body: string }> = [
    {
      heading: 'Abstract',
      body: lead || paper.summary,
    },
  ];

  if (findings) {
    sections.push({
      heading: 'Methodology & Key Findings',
      body: findings,
    });
  }

  sections.push({
    heading: 'Publication Metadata',
    body: [
      `arXiv Identifier: ${paper.id} (${paper.version})`,
      `Primary Subject: ${paper.primaryCategory}`,
      `Subjects: ${paper.categories.join(', ')}`,
      `Published: ${formatPaperDate(paper.published)}`,
      paper.comment ? `Author Note: ${paper.comment}` : null,
      paper.journalRef ? `Journal Reference: ${paper.journalRef}` : null,
      paper.doi ? `DOI: ${paper.doi}` : null,
    ]
      .filter(Boolean)
      .join('\n'),
  });

  return sections;
}

export const SEED_PAPERS: ArxivPaper[] = [
  {
    id: '2611.04192',
    version: 'v1',
    title: 'Sparse Linear Attention for Long-Context Mobile Inference',
    summary:
      'Deploying long-context transformers on mobile NPUs remains constrained by quadratic KV-cache memory growth. We introduce block-sparse linear routing with learned anchor tokens that reduces peak DRAM bandwidth by 4.3x on 32k-token sequences while matching dense attention perplexity across code, scientific summarization, and multi-document retrieval benchmarks.',
    authors: ['Elena Vance', 'Kenji Takahashi', 'Soraia Mendes'],
    primaryCategory: 'cs.LG',
    categories: ['cs.LG', 'cs.AI', 'cs.CL'],
    published: '2026-11-28T16:40:00Z',
    updated: '2026-11-28T16:40:00Z',
    pdfUrl: 'https://arxiv.org/pdf/2611.04192.pdf',
    absUrl: 'https://arxiv.org/abs/2611.04192',
    comment: '14 pages, 6 figures, mobile NPU benchmarks included',
  },
  {
    id: '2611.03981',
    version: 'v2',
    title: 'Deterministic Tool-Use Verification in Autonomous Research Agents',
    summary:
      'Language agents querying external scientific APIs frequently hallucinate citations or silently drop malformed records. We formalize a typed execution contract with post-condition assertions over bibliographic feeds, cutting unsupported claim rates from 14.2% to 0.8% across 1,200 multi-hop literature synthesis tasks.',
    authors: ['Marcus Lindqvist', 'Priya Nair', 'David Okafor'],
    primaryCategory: 'cs.AI',
    categories: ['cs.AI', 'cs.CL'],
    published: '2026-11-27T11:15:00Z',
    updated: '2026-11-29T09:05:00Z',
    pdfUrl: 'https://arxiv.org/pdf/2611.03981.pdf',
    absUrl: 'https://arxiv.org/abs/2611.03981',
    comment: 'Accepted to NeurIPS Workshop on Reliable Agents',
  },
  {
    id: '2611.03510',
    version: 'v1',
    title: 'Rectified Flow Distillation for Real-Time Edge Diffusion Models',
    summary:
      'Iterative denoising requires dozens of neural function evaluations, prohibiting interactive synthesis on handheld devices. Using progressive trajectory straightening and quantized feature adapters, our two-step distilled diffusion model achieves 2.41 FID on ImageNet-512 in 190ms on mobile GPUs.',
    authors: ['Hana Kováčová', 'Lucas Moreau', 'Wei-Lin Chen'],
    primaryCategory: 'cs.CV',
    categories: ['cs.CV', 'cs.LG'],
    published: '2026-11-26T18:00:00Z',
    updated: '2026-11-26T18:00:00Z',
    pdfUrl: 'https://arxiv.org/pdf/2611.03510.pdf',
    absUrl: 'https://arxiv.org/abs/2611.03510',
  },
  {
    id: '2611.03104',
    version: 'v1',
    title: 'Zero-Shot Tactile Grasp Adaptation via Cross-Modal Policy Priors',
    summary:
      'Robotic manipulators operating outside structured factory cells face unseen object compliances and friction coefficients. We align high-resolution visuo-tactile embeddings with kinesthetic demonstration trajectories, improving fragile object grasp success by 29% across 45 novel household geometries.',
    authors: ['Mateo Alvarez', 'Aisha Bello', 'Jonas Richter'],
    primaryCategory: 'cs.RO',
    categories: ['cs.RO', 'cs.CV', 'cs.AI'],
    published: '2026-11-25T14:22:00Z',
    updated: '2026-11-25T14:22:00Z',
    pdfUrl: 'https://arxiv.org/pdf/2611.03104.pdf',
    absUrl: 'https://arxiv.org/abs/2611.03104',
    comment: 'Project page and hardware CAD files released',
  },
  {
    id: '2611.02890',
    version: 'v1',
    title: 'Error-Mitigated Variational Quantum Circuits Under Correlated Crosstalk',
    summary:
      'Superconducting processors exhibit spatially correlated ZZ crosstalk that degrades shallow variational ansätze. We derive an analytical noise-inversion schedule coupled with randomized compiling, recovering ground-state energy estimates within chemical accuracy on 24-qubit molecular Hamiltonians.',
    authors: ['Claire Dubois', 'Arjun Subramanian'],
    primaryCategory: 'quant-ph',
    categories: ['quant-ph', 'math.OC'],
    published: '2026-11-24T09:50:00Z',
    updated: '2026-11-24T09:50:00Z',
    pdfUrl: 'https://arxiv.org/pdf/2611.02890.pdf',
    absUrl: 'https://arxiv.org/abs/2611.02890',
  },
  {
    id: '2611.02411',
    version: 'v3',
    title: 'Conformal Calibration for Non-Stationary Streaming Forecasts',
    summary:
      'Distribution shift breaks finite-sample coverage guarantees of split conformal prediction. We propose an adaptive exponential-weighted quantile tracker with provable O(1/sqrt(T)) dynamic regret under piecewise drift, validated across clinical telemetry and grid load datasets.',
    authors: ['Nadia Al-Mansoor', 'Thomas Berger', 'Rohan Kulkarni'],
    primaryCategory: 'stat.ML',
    categories: ['stat.ML', 'cs.LG', 'math.OC'],
    published: '2026-11-22T15:10:00Z',
    updated: '2026-11-27T12:00:00Z',
    pdfUrl: 'https://arxiv.org/pdf/2611.02411.pdf',
    absUrl: 'https://arxiv.org/abs/2611.02411',
  },
];
