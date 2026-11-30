import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import {
  buildArxivApiUrl,
  decodeXmlEntities,
  parseArxivAtomFeed,
  parseArxivRssMailing,
  SEED_PAPERS,
} from './src/utils/arxivParser.ts';
import { ALL_ARCHIVE_RSS_CODES } from './src/utils/arxivTaxonomy.ts';
import type { ArxivCategory, ArxivPaper, ArxivSortBy } from './src/types/arxiv.ts';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

function readVersionJson() {
  try {
    const raw = fs.readFileSync(path.resolve(process.cwd(), 'version.json'), 'utf8');
    return JSON.parse(raw);
  } catch {
    return {
      versionName: '1.0.0',
      versionCode: 10000,
      appId: 'com.arxivlab.mobile',
      appName: 'arxivLab',
    };
  }
}

function parseFieldsParam(raw: unknown): string[] {
  if (typeof raw !== 'string') return [];
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter((s) => /^[a-z\-]+(\.[a-z\-]+)?$/i.test(s) && s !== 'all')
    .slice(0, 20);
}

function filterSeedPapers(params: {
  query: string;
  category: ArxivCategory;
  fields?: string[];
  author: string;
}): ArxivPaper[] {
  const q = params.query.trim().toLowerCase();
  const a = params.author.trim().toLowerCase();
  const fields = params.fields || [];

  return SEED_PAPERS.filter((paper) => {
    if (fields.length > 0) {
      const matchesField = fields.some(
        (f) => paper.primaryCategory === f || paper.categories.includes(f)
      );
      if (!matchesField) return false;
    } else if (params.category !== 'all') {
      const hasCat =
        paper.primaryCategory === params.category || paper.categories.includes(params.category);
      if (!hasCat) return false;
    }
    if (a) {
      const hasAuthor = paper.authors.some((name) => name.toLowerCase().includes(a));
      if (!hasAuthor) return false;
    }
    if (q) {
      const haystack = `${paper.title} ${paper.summary} ${paper.authors.join(' ')} ${paper.id}`.toLowerCase();
      const terms = q.split(/\s+/).filter(Boolean);
      if (!terms.every((t) => haystack.includes(t))) return false;
    }
    return true;
  });
}

function extractHtmlSections(html: string): Array<{ heading: string; body: string }> {
  const sections: Array<{ heading: string; body: string }> = [];
  const sectionRegex = /<section[^>]*class="[^"]*ltx_section[^"]*"[^>]*>([\s\S]*?)<\/section>/gi;
  let match: RegExpExecArray | null = sectionRegex.exec(html);

  while (match && sections.length < 10) {
    const block = match[1];
    const headingMatch = /<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/i.exec(block);
    const heading = headingMatch
      ? decodeXmlEntities(headingMatch[1].replace(/<[^>]+>/g, ' '))
      : `Section ${sections.length + 1}`;

    const paragraphs = [...block.matchAll(/<p[^>]*class="[^"]*ltx_p[^"]*"[^>]*>([\s\S]*?)<\/p>/gi)]
      .map((p) => decodeXmlEntities(p[1].replace(/<[^>]+>/g, ' ')))
      .filter((t) => t.length > 20);

    if (paragraphs.length > 0) {
      sections.push({
        heading,
        body: paragraphs.slice(0, 4).join('\n\n'),
      });
    }
    match = sectionRegex.exec(html);
  }

  return sections;
}

async function createServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      version: readVersionJson(),
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/arxiv', async (req, res) => {
    const query = typeof req.query.query === 'string' ? req.query.query.slice(0, 200) : '';
    const category = (typeof req.query.category === 'string'
      ? req.query.category
      : 'all') as ArxivCategory;
    const fields = parseFieldsParam(req.query.fields);
    const author = typeof req.query.author === 'string' ? req.query.author.slice(0, 120) : '';
    const start = Number.parseInt(String(req.query.start || '0'), 10) || 0;
    const maxResults = Number.parseInt(String(req.query.maxResults || '20'), 10) || 20;
    const sortBy = (
      ['submittedDate', 'lastUpdatedDate', 'relevance'].includes(String(req.query.sortBy))
        ? String(req.query.sortBy)
        : 'submittedDate'
    ) as ArxivSortBy;
    const sortOrder = req.query.sortOrder === 'ascending' ? 'ascending' : 'descending';

    const apiUrl = buildArxivApiUrl({
      query,
      category,
      fields,
      author,
      start,
      maxResults,
      sortBy,
      sortOrder,
    });

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 8000);
      const upstream = await fetch(apiUrl, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'arxivLab-Mobile/1.0 (mailto:research@arxivlab.local)',
          Accept: 'application/atom+xml, application/xml, text/xml',
        },
      });
      clearTimeout(timeout);

      if (!upstream.ok) {
        throw new Error(`arXiv API responded with ${upstream.status}`);
      }

      const xml = await upstream.text();
      const parsed = parseArxivAtomFeed(xml);

      res.json({
        papers: parsed.papers,
        totalResults: parsed.totalResults,
        source: 'live',
      });
    } catch (error) {
      const fallback = filterSeedPapers({ query, category, fields, author });
      res.json({
        papers: fallback,
        totalResults: fallback.length,
        source: 'offline-archive',
        notice:
          error instanceof Error
            ? `Showing curated offline papers (${error.message})`
            : 'Showing curated offline papers',
      });
    }
  });

  app.get('/api/arxiv/mailing', async (req, res) => {
    const fields = parseFieldsParam(req.query.fields);
    const query = typeof req.query.query === 'string' ? req.query.query.slice(0, 200).trim().toLowerCase() : '';
    const announceFilter =
      typeof req.query.announceType === 'string' ? req.query.announceType.trim().toLowerCase() : 'all';

    // When "All Fields" is active (no specific fields selected), query major arXiv archives
    const rssTargets = fields.length > 0 ? fields.slice(0, 12) : ALL_ARCHIVE_RSS_CODES;
    const rssUrl = `https://rss.arxiv.org/rss/${rssTargets.join('+')}`;

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 9000);
      const upstream = await fetch(rssUrl, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'arxivLab-Mobile/1.0 (mailto:research@arxivlab.local)',
          Accept: 'application/rss+xml, application/xml, text/xml',
        },
      });
      clearTimeout(timeout);

      if (!upstream.ok) {
        throw new Error(`arXiv RSS responded with ${upstream.status}`);
      }

      const xml = await upstream.text();
      const parsed = parseArxivRssMailing(xml);
      let papers = parsed.papers;

      // On weekends/holidays when RSS mailing is empty, fetch latest submissions via Atom
      if (papers.length === 0) {
        const fallbackUrl = buildArxivApiUrl({
          fields: fields.length > 0 ? fields : undefined,
          maxResults: 30,
          sortBy: 'submittedDate',
          sortOrder: 'descending',
        });
        const atomRes = await fetch(fallbackUrl, {
          headers: { 'User-Agent': 'arxivLab-Mobile/1.0' },
        });
        if (atomRes.ok) {
          const atomXml = await atomRes.text();
          papers = parseArxivAtomFeed(atomXml).papers.map((p) => ({
            ...p,
            announceType: 'new',
          }));
        }
      }

      if (announceFilter !== 'all') {
        papers = papers.filter((p) =>
          announceFilter === 'replace'
            ? p.announceType === 'replace' || p.announceType === 'replace-cross'
            : p.announceType === announceFilter
        );
      }

      if (query) {
        const terms = query.split(/\s+/).filter(Boolean);
        papers = papers.filter((p) => {
          const hay = `${p.title} ${p.summary} ${p.authors.join(' ')} ${p.id}`.toLowerCase();
          return terms.every((t) => hay.includes(t));
        });
      }

      res.json({
        papers: papers.slice(0, 60),
        totalResults: papers.length,
        mailingDate: parsed.mailingDate,
        source: 'live',
      });
    } catch (error) {
      let fallback = filterSeedPapers({ query, category: 'all', fields, author: '' });
      if (announceFilter !== 'all') {
        fallback = fallback.filter((p) => p.announceType === announceFilter);
      }
      res.json({
        papers: fallback,
        totalResults: fallback.length,
        mailingDate: null,
        source: 'offline-archive',
        notice:
          error instanceof Error
            ? `Showing offline mailing archive (${error.message})`
            : 'Showing offline mailing archive',
      });
    }
  });

  app.get('/api/arxiv/html/:id', async (req, res) => {
    const rawId = req.params.id;
    if (!/^[a-zA-Z0-9.\-_]+$/.test(rawId)) {
      res.status(400).json({ error: 'Invalid arXiv ID' });
      return;
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 7000);
      const upstream = await fetch(`https://arxiv.org/html/${encodeURIComponent(rawId)}`, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'arxivLab-Mobile/1.0',
        },
      });
      clearTimeout(timeout);

      if (!upstream.ok) {
        res.json({ sections: null });
        return;
      }

      const html = await upstream.text();
      const sections = extractHtmlSections(html);
      res.json({ sections: sections.length > 0 ? sections : null });
    } catch {
      res.json({ sections: null });
    }
  });

  app.get('/api/arxiv/pdf/:id', async (req, res) => {
    const rawId = req.params.id;
    if (!/^[a-zA-Z0-9.\-_]+$/.test(rawId)) {
      res.status(400).json({ error: 'Invalid arXiv ID' });
      return;
    }

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 15000);
      const upstream = await fetch(`https://arxiv.org/pdf/${encodeURIComponent(rawId)}.pdf`, {
        signal: controller.signal,
        headers: {
          'User-Agent': 'arxivLab-Mobile/1.0',
        },
      });
      clearTimeout(timeout);

      if (!upstream.ok) {
        res.status(upstream.status).json({ error: 'PDF unavailable from arXiv' });
        return;
      }

      const arrayBuf = await upstream.arrayBuffer();
      const buffer = Buffer.from(arrayBuf);
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `inline; filename="${rawId}.pdf"`);
      res.setHeader('Content-Length', String(buffer.length));
      res.send(buffer);
    } catch {
      res.status(502).json({ error: 'Unable to fetch PDF from arXiv' });
    }
  });

  const httpServer = http.createServer(app);

  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`arxivLab Mobile server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
