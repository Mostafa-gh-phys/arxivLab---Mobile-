import type { ArxivPaper, SearchAlert } from '../types/arxiv';

export function matchesPaperToAlert(paper: ArxivPaper, alert: SearchAlert): boolean {
  if (alert.category !== 'all') {
    const hasCat =
      paper.primaryCategory === alert.category || paper.categories.includes(alert.category);
    if (!hasCat) return false;
  }

  if (alert.authorFilter.trim()) {
    const target = alert.authorFilter.trim().toLowerCase();
    const matchesAuthor = paper.authors.some((a) => a.toLowerCase().includes(target));
    if (!matchesAuthor) return false;
  }

  const query = alert.query.trim().toLowerCase();
  if (!query) return true;

  const haystack = `${paper.title} ${paper.summary} ${paper.authors.join(' ')} ${paper.id}`.toLowerCase();
  const terms = query
    .replace(/\b(ti|au|abs|cat|all):/gi, '')
    .replace(/["()]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length > 1 && t !== 'and' && t !== 'or');

  if (terms.length === 0) return true;
  return terms.every((term) => haystack.includes(term));
}

export function evaluateAlertMatches(
  alert: SearchAlert,
  candidatePapers: ArxivPaper[],
  checkedAtIso: string
): {
  updatedAlert: SearchAlert;
  newMatches: ArxivPaper[];
} {
  const seenSet = new Set(alert.seenPaperIds);
  const matching = candidatePapers.filter((paper) => matchesPaperToAlert(paper, alert));
  const newMatches = matching.filter((paper) => !seenSet.has(paper.id));

  const existingById = new Map<string, ArxivPaper>();
  for (const p of newMatches) existingById.set(p.id, p);
  for (const p of alert.matchedPapers) {
    if (!existingById.has(p.id)) existingById.set(p.id, p);
  }

  const mergedMatched = Array.from(existingById.values()).slice(0, 30);

  return {
    newMatches,
    updatedAlert: {
      ...alert,
      lastCheckedAt: checkedAtIso,
      matchedPapers: mergedMatched,
      unreadCount: alert.unreadCount + newMatches.length,
    },
  };
}

export function markAlertAsRead(alert: SearchAlert): SearchAlert {
  const seen = new Set(alert.seenPaperIds);
  for (const p of alert.matchedPapers) {
    seen.add(p.id);
  }
  return {
    ...alert,
    seenPaperIds: Array.from(seen),
    unreadCount: 0,
  };
}

export function getTotalUnreadAlertCount(alerts: SearchAlert[]): number {
  return alerts.reduce((sum, alert) => sum + (alert.enabled ? alert.unreadCount : 0), 0);
}
