import React from 'react';
import { Plus } from 'lucide-react';
import type { AppTab } from '../types/arxiv';

interface AppHeaderProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onCreateAlert: () => void;
  unreadAlertsCount: number;
  offlineCount: number;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string }> = [
  { id: 'discover', label: 'Discover' },
  { id: 'bookmarks', label: 'Bookmarks' },
  { id: 'offline', label: 'Offline' },
  { id: 'alerts', label: 'Alerts' },
  { id: 'settings', label: 'Settings' },
];

export const AppHeader: React.FC<AppHeaderProps> = ({
  activeTab,
  onSelectTab,
  onCreateAlert,
  unreadAlertsCount,
  offlineCount,
}) => {
  const activeTitle = NAV_ITEMS.find((item) => item.id === activeTab)?.label || 'Discover';

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-md dark:border-slate-800 dark:bg-[#0B0F14]/95">
      {/* Desktop 3-Zone Top Bar */}
      <div className="mx-auto hidden max-w-7xl items-center justify-between gap-8 px-6 py-3 md:flex">
        <a
          href="#discover"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('discover');
          }}
          className="text-xl font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
        >
          arxiv<span className="text-[#B31B1B] dark:text-red-400">Lab</span>
        </a>

        <nav aria-label="Primary navigation" className="flex items-center gap-6">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            const countSuffix =
              item.id === 'alerts' && unreadAlertsCount > 0
                ? ` (${unreadAlertsCount})`
                : item.id === 'offline' && offlineCount > 0
                ? ` (${offlineCount})`
                : '';

            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`min-h-[40px] px-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 border-b-2 ${
                  isActive
                    ? 'border-[#B31B1B] text-slate-900 dark:border-red-400 dark:text-slate-100'
                    : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                }`}
              >
                {item.label}
                {countSuffix}
              </button>
            );
          })}
        </nav>

        <div className="shrink-0">
          <button
            type="button"
            onClick={onCreateAlert}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#B31B1B] px-4 py-2 text-sm font-semibold text-white transition-colors hover:bg-[#991B1B] whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>New Alert</span>
          </button>
        </div>
      </div>

      {/* Mobile Compact 52px Top Bar */}
      <div className="flex h-[52px] items-center justify-between px-4 md:hidden">
        <a
          href="#discover"
          onClick={(e) => {
            e.preventDefault();
            onSelectTab('discover');
          }}
          className="text-base font-bold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0"
        >
          arxiv<span className="text-[#B31B1B] dark:text-red-400">Lab</span>
        </a>

        <h1 className="text-sm font-semibold text-slate-700 dark:text-slate-300 truncate px-2">
          {activeTitle}
        </h1>

        <button
          type="button"
          onClick={onCreateAlert}
          aria-label="Create search alert"
          className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-[#B31B1B] hover:bg-slate-100 dark:text-red-400 dark:hover:bg-slate-800 shrink-0"
        >
          <Plus className="h-5 w-5" />
        </button>
      </div>
    </header>
  );
};
