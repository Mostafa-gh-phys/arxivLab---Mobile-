import React from 'react';
import { Bell, CheckCheck, Plus, RefreshCw, Trash2 } from 'lucide-react';
import type { ArxivPaper, SearchAlert } from '../types/arxiv';
import { formatPaperDate } from '../utils/arxivParser';

interface AlertsViewProps {
  alerts: SearchAlert[];
  checkingIds: Record<string, boolean>;
  checkingAll: boolean;
  onOpenNewAlert: () => void;
  onCheckAll: () => void;
  onCheckAlert: (alert: SearchAlert) => void;
  onToggleEnabled: (alertId: string) => void;
  onMarkRead: (alertId: string) => void;
  onRemoveAlert: (alertId: string) => void;
  onOpenPaper: (paper: ArxivPaper) => void;
}

export const AlertsView: React.FC<AlertsViewProps> = ({
  alerts,
  checkingIds,
  checkingAll,
  onOpenNewAlert,
  onCheckAll,
  onCheckAlert,
  onToggleEnabled,
  onMarkRead,
  onRemoveAlert,
  onOpenPaper,
}) => {
  return (
    <section aria-label="Custom search alerts" className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
            Search Alerts
          </h2>
          <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
            Track new arXiv submissions by keywords, subject category, and author.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {alerts.length > 0 && (
            <button
              type="button"
              onClick={onCheckAll}
              disabled={checkingAll}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50 disabled:opacity-60 dark:border-slate-700 dark:bg-[#131922] dark:text-slate-100 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <RefreshCw
                className={`h-4 w-4 ${checkingAll ? 'animate-spin' : ''}`}
                aria-hidden="true"
              />
              <span>{checkingAll ? 'Checking...' : 'Check All Now'}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onOpenNewAlert}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#B31B1B] px-4 text-xs font-semibold text-white hover:bg-[#991B1B] whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Create Alert</span>
          </button>
        </div>
      </div>

      {alerts.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center dark:border-slate-800 dark:bg-[#131922]">
          <Bell className="mx-auto h-8 w-8 text-slate-400" aria-hidden="true" />
          <h3 className="mt-3 text-base font-semibold text-slate-900 dark:text-slate-100">
            No custom search alerts configured
          </h3>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Create an alert rule to monitor new arXiv papers matching your research focus.
          </p>
          <button
            type="button"
            onClick={onOpenNewAlert}
            className="mt-4 min-h-[44px] rounded-xl bg-[#B31B1B] px-5 text-sm font-semibold text-white hover:bg-[#991B1B]"
          >
            Create First Alert
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {alerts.map((alert) => {
            const isChecking = Boolean(checkingIds[alert.id]);
            return (
              <article
                key={alert.id}
                className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5 dark:border-slate-800 dark:bg-[#131922]"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400 pt-1">
                        <span className="font-semibold text-[#B31B1B] dark:text-red-400">
                          {alert.category === 'all' ? 'All Categories' : alert.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{alert.frequency}</span>
                        <span aria-hidden="true">·</span>
                        <span>{alert.enabled ? 'Active' : 'Paused'}</span>
                        {alert.unreadCount > 0 && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                              {alert.unreadCount} new {alert.unreadCount === 1 ? 'match' : 'matches'}
                            </span>
                          </>
                        )}
                      </div>

                      <button
                        type="button"
                        onClick={() => onRemoveAlert(alert.id)}
                        aria-label={`Delete alert ${alert.title}`}
                        className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-400 hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40 dark:hover:text-red-300 shrink-0 sm:hidden"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>

                    <h3 className="mt-1 text-base font-bold text-slate-900 dark:text-slate-100">
                      {alert.title}
                    </h3>

                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      {alert.query ? `Query: "${alert.query}"` : 'All recent papers in category'}
                      {alert.authorFilter ? ` · Author: ${alert.authorFilter}` : ''}
                      {alert.lastCheckedAt
                        ? ` · Last checked ${formatPaperDate(alert.lastCheckedAt)}`
                        : ' · Not checked yet'}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onCheckAlert(alert)}
                      disabled={isChecking || !alert.enabled}
                      className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50 dark:bg-slate-100 dark:text-slate-900 whitespace-nowrap"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${isChecking ? 'animate-spin' : ''}`}
                        aria-hidden="true"
                      />
                      <span>{isChecking ? 'Checking...' : 'Check Now'}</span>
                    </button>

                    {alert.unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={() => onMarkRead(alert.id)}
                        className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-300 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800 whitespace-nowrap"
                      >
                        <CheckCheck className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Mark Seen</span>
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onToggleEnabled(alert.id)}
                      aria-pressed={alert.enabled}
                      className="min-h-[44px] rounded-xl border border-slate-200 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800 whitespace-nowrap"
                    >
                      {alert.enabled ? 'Pause' : 'Resume'}
                    </button>

                    <button
                      type="button"
                      onClick={() => onRemoveAlert(alert.id)}
                      aria-label={`Delete alert ${alert.title}`}
                      className="hidden sm:flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 hover:bg-red-50 hover:text-red-700 dark:text-slate-400 dark:hover:bg-red-950/40 dark:hover:text-red-300"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                {alert.matchedPapers.length > 0 && (
                  <div className="mt-4 border-t border-slate-100 pt-3 dark:border-slate-800">
                    <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                      Recent Matched Papers ({alert.matchedPapers.length})
                    </div>
                    <ul className="mt-2 divide-y divide-slate-100 dark:divide-slate-800/70">
                      {alert.matchedPapers.slice(0, 5).map((paper) => (
                        <li key={paper.id} className="py-2">
                          <button
                            type="button"
                            onClick={() => onOpenPaper(paper)}
                            className="w-full text-left group"
                          >
                            <div className="text-sm font-medium text-slate-900 group-hover:text-[#B31B1B] dark:text-slate-100 dark:group-hover:text-red-400">
                              {paper.title}
                            </div>
                            <div className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
                              <span className="font-mono-code">{paper.id}</span>
                              {' · '}
                              <span>{paper.authors.slice(0, 2).join(', ')}</span>
                              {' · '}
                              <span>{formatPaperDate(paper.published)}</span>
                            </div>
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
