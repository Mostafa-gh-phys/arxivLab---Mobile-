import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildArxivQuery,
  extractArxivHtmlSections,
  extractArxivId,
  formatBibTeX,
  parseArxivAtomFeed,
  parseArxivRssMailing,
  SEED_PAPERS,
} from './arxivParser';
import { filterOfflinePapers } from './arxivClient';

const SAMPLE_ATOM_XML = `<?xml version="1.0" encoding="UTF-8"?>
<feed xmlns="http://www.w3.org/2005/Atom" xmlns:opensearch="http://a9.com/-/spec/opensearch/1.1/" xmlns:arxiv="http://arxiv.org/schemas/atom">
  <opensearch:totalResults>42</opensearch:totalResults>
  <entry>
    <id>http://arxiv.org/abs/2611.09999v2</id>
    <updated>2026-11-29T10:00:00Z</updated>
    <published>2026-11-28T08:30:00Z</published>
    <title>Efficient   Token Compression &amp; Routing</title>
    <summary>We propose an adaptive compression layer for mobile inference.</summary>
    <author><name>Ada Lovelace</name></author>
    <author><name>Alan Turing</name></author>
    <arxiv:primary_category term="cs.CL"/>
    <category term="cs.CL"/>
    <category term="cs.LG"/>
    <link title="pdf" href="http://arxiv.org/pdf/2611.09999v2" type="application/pdf"/>
  </entry>
</feed>`;

const SAMPLE_RSS_MAILING_XML = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:arxiv="http://arxiv.org/schemas/atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>cs.AI updates on arXiv.org</title>
    <pubDate>Mon, 30 Nov 2026 00:00:00 -0500</pubDate>
    <item>
      <title>CardioJEPA: Holistic Cardiac Representations</title>
      <link>https://arxiv.org/abs/2611.34961</link>
      <description>arXiv:2611.34961v1 Announce Type: new Abstract: Predictive alignment for ECG representations.</description>
      <guid isPermaLink="false">oai:arXiv.org:2611.34961v1</guid>
      <category>cs.LG</category>
      <category>cs.AI</category>
      <pubDate>Mon, 30 Nov 2026 00:00:00 -0500</pubDate>
      <arxiv:announce_type>new</arxiv:announce_type>
      <dc:creator>Daniel Uyterlinde, Laura Alvarez-Florez</dc:creator>
    </item>
    <item>
      <title>Cross-Modal Policy Priors</title>
      <link>https://arxiv.org/abs/2611.34999</link>
      <description>arXiv:2611.34999v1 Announce Type: cross Abstract: Robotic grasp transfer across domains.</description>
      <guid isPermaLink="false">oai:arXiv.org:2611.34999v1</guid>
      <category>cs.RO</category>
      <arxiv:announce_type>cross</arxiv:announce_type>
      <dc:creator>Mateo Alvarez</dc:creator>
    </item>
  </channel>
</rss>`;

test('extractArxivId extracts id and version cleanly', () => {
  assert.deepEqual(extractArxivId('http://arxiv.org/abs/2611.09999v2'), {
    id: '2611.09999',
    version: 'v2',
  });
  assert.deepEqual(extractArxivId('2401.12345'), {
    id: '2401.12345',
    version: 'v1',
  });
});

test('parseArxivAtomFeed parses entries, authors, categories, and PDF links', () => {
  const result = parseArxivAtomFeed(SAMPLE_ATOM_XML);
  assert.equal(result.totalResults, 42);
  assert.equal(result.papers.length, 1);
  const paper = result.papers[0];
  assert.equal(paper.id, '2611.09999');
  assert.equal(paper.version, 'v2');
  assert.equal(paper.title, 'Efficient Token Compression & Routing');
  assert.deepEqual(paper.authors, ['Ada Lovelace', 'Alan Turing']);
  assert.equal(paper.primaryCategory, 'cs.CL');
  assert.deepEqual(paper.categories, ['cs.CL', 'cs.LG']);
  assert.equal(paper.pdfUrl, 'https://arxiv.org/pdf/2611.09999v2');
});

test('parseArxivRssMailing parses daily mailing items with announce types and clean abstracts', () => {
  const result = parseArxivRssMailing(SAMPLE_RSS_MAILING_XML);
  assert.equal(result.mailingDate, 'Mon, 30 Nov 2026 00:00:00 -0500');
  assert.equal(result.papers.length, 2);
  assert.equal(result.papers[0].id, '2611.34961');
  assert.equal(result.papers[0].announceType, 'new');
  assert.equal(result.papers[0].summary, 'Predictive alignment for ECG representations.');
  assert.deepEqual(result.papers[0].authors, ['Daniel Uyterlinde', 'Laura Alvarez-Florez']);
  assert.equal(result.papers[1].announceType, 'cross');
});

test('buildArxivQuery constructs valid query with multi-field selection, author, and terms', () => {
  const q = buildArxivQuery({
    query: 'sparse attention',
    category: 'cs.LG',
    author: 'Elena Vance',
  });
  assert.equal(q, 'cat:cs.LG AND au:"Elena Vance" AND (all:sparse AND all:attention)');

  const multiFieldQ = buildArxivQuery({
    fields: ['cs.AI', 'quant-ph'],
    query: 'routing',
  });
  assert.equal(multiFieldQ, '(cat:cs.AI OR cat:quant-ph) AND (all:routing)');
});

test('formatBibTeX produces well-formed article entry', () => {
  const bib = formatBibTeX(SEED_PAPERS[0]);
  assert.match(bib, /@article\{vance2026sparse,/);
  assert.match(bib, /eprint=\{2611\.04192\}/);
  assert.match(bib, /primaryClass=\{cs\.LG\}/);
});

test('extractArxivHtmlSections extracts structured LaTeXML sections', () => {
  const html = `
    <section class="ltx_section">
      <h2>1 Introduction</h2>
      <p class="ltx_p">Transformers on mobile devices face strict memory bandwidth budgets across long prompts.</p>
    </section>
  `;
  const sections = extractArxivHtmlSections(html);
  assert.equal(sections.length, 1);
  assert.equal(sections[0].heading, '1 Introduction');
  assert.match(sections[0].body, /strict memory bandwidth budgets/);
});

test('filterOfflinePapers filters by fields, announceType, and query', () => {
  const quantum = filterOfflinePapers({ fields: ['quant-ph'] });
  assert.equal(quantum.length, 1);
  assert.equal(quantum[0].id, '2611.02890');

  const newOnly = filterOfflinePapers({ announceType: 'new', query: 'mobile' });
  assert.equal(newOnly.length, 2);
});
