import { useCallback, useEffect, useMemo, useState } from 'react';
import type { AlertFrequency, ArxivCategory, ArxivPaper, SearchAlert } from '../types/arxiv';
import {
  evaluateAlertMatches,
  getTotalUnreadAlertCount,
  markAlertAsRead,
} from '../utils/alertsEngine';
import { SEED_PAPERS } from '../utils/arxivParser';
import {
  deleteSearchAlertRecord,
  loadSearchAlerts,
  saveSearchAlertRecord,
} from '../utils/storage';

export function useAlerts() {
  const [alerts, setAlerts] = useState<SearchAlert[]>([]);
  const [checkingIds, setCheckingIds] = useState<Record<string, boolean>>({});
  const [checkingAll, setCheckingAll] = useState(false);

  useEffect(() => {
    let active = true;
    loadSearchAlerts()
      .then((loaded) => {
        if (active) {
          setAlerts(loaded.sort((a, b) => b.createdAt.localeCompare(a.createdAt)));
        }
      })
      .catch(() => {
        // Ignore
      });
    return () => {
      active = false;
    };
  }, []);

  const totalUnreadCount = useMemo(() => getTotalUnreadAlertCount(alerts), [alerts]);

  const createAlert = useCallback(
    async (input: {
      title: string;
      query: string;
      category: ArxivCategory;
      authorFilter: string;
      frequency: AlertFrequency;
    }) => {
      const next: SearchAlert = {
        id: 'alert-' + Date.now().toString(36),
        title: input.title.trim(),
        query: input.query.trim(),
        category: input.category,
        authorFilter: input.authorFilter.trim(),
        frequency: input.frequency,
        enabled: true,
        createdAt: new Date().toISOString(),
        lastCheckedAt: null,
        seenPaperIds: [],
        matchedPapers: [],
        unreadCount: 0,
      };
      setAlerts((prev) => [next, ...prev]);
      await saveSearchAlertRecord(next);
      return next;
    },
    []
  );

  const toggleAlertEnabled = useCallback(
    async (alertId: string) => {
      const target = alerts.find((a) => a.id === alertId);
      if (!target) return;
      const updated = { ...target, enabled: !target.enabled };
      setAlerts((prev) => prev.map((a) => (a.id === alertId ? updated : a)));
      await saveSearchAlertRecord(updated);
    },
    [alerts]
  );

  const removeAlert = useCallback(async (alertId: string) => {
    setAlerts((prev) => prev.filter((a) => a.id !== alertId));
    await deleteSearchAlertRecord(alertId);
  }, []);

  const markRead = useCallback(
    async (alertId: string) => {
      const target = alerts.find((a) => a.id === alertId);
      if (!target) return;
      const updated = markAlertAsRead(target);
      setAlerts((prev) => prev.map((a) => (a.id === alertId ? updated : a)));
      await saveSearchAlertRecord(updated);
    },
    [alerts]
  );

  const runAlertCheck = useCallback(async (alert: SearchAlert): Promise<SearchAlert> => {
    setCheckingIds((prev) => ({ ...prev, [alert.id]: true }));
    try {
      let candidates: ArxivPaper[] = [];
      try {
        const params = new URLSearchParams({
          query: alert.query,
          category: alert.category,
          author: alert.authorFilter,
          sortBy: 'submittedDate',
          sortOrder: 'descending',
          maxResults: '15',
        });
        const res = await fetch(`/api/arxiv?${params.toString()}`);
        if (res.ok) {
          const data = (await res.json()) as { papers: ArxivPaper[] };
          candidates = data.papers;
        }
      } catch {
        candidates = SEED_PAPERS;
      }

      if (candidates.length === 0) {
        candidates = SEED_PAPERS;
      }

      const { updatedAlert } = evaluateAlertMatches(
        alert,
        candidates,
        new Date().toISOString()
      );
      setAlerts((prev) => prev.map((a) => (a.id === alert.id ? updatedAlert : a)));
      await saveSearchAlertRecord(updatedAlert);
      return updatedAlert;
    } finally {
      setCheckingIds((prev) => {
        const next = { ...prev };
        delete next[alert.id];
        return next;
      });
    }
  }, []);

  const checkAllAlerts = useCallback(async () => {
    const enabledAlerts = alerts.filter((a) => a.enabled);
    if (enabledAlerts.length === 0) return;
    setCheckingAll(true);
    try {
      for (const alert of enabledAlerts) {
        await runAlertCheck(alert);
      }
    } finally {
      setCheckingAll(false);
    }
  }, [alerts, runAlertCheck]);

  return {
    alerts,
    totalUnreadCount,
    checkingIds,
    checkingAll,
    createAlert,
    toggleAlertEnabled,
    removeAlert,
    markRead,
    runAlertCheck,
    checkAllAlerts,
  };
}
