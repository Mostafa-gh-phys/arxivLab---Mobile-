import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildArxivQuery,
  extractArxivId,
  formatBibTeX,
  parseArxivAtomFeed,
  SEED_PAPERS,
} from './arxivParser';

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

test('buildArxivQuery constructs valid query with category, author, and terms', () => {
  const q = buildArxivQuery({
    query: 'sparse attention',
    category: 'cs.LG',
    author: 'Elena Vance',
  });
  assert.equal(q, 'cat:cs.LG AND au:"Elena Vance" AND (all:sparse AND all:attention)');
});

test('formatBibTeX produces well-formed article entry', () => {
  const bib = formatBibTeX(SEED_PAPERS[0]);
  assert.match(bib, /@article\{vance2026sparse,/);
  assert.match(bib, /eprint=\{2611\.04192\}/);
  assert.match(bib, /primaryClass=\{cs\.LG\}/);
});
