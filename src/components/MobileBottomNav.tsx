import React from 'react';
import { Bell, Bookmark, Compass, Download, Settings } from 'lucide-react';
import type { AppTab } from '../types/arxiv';

interface MobileBottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  unreadAlertsCount: number;
  offlineCount: number;
}

const TABS: Array<{
  id: AppTab;
  label: string;
  Icon: React.FC<{ className?: string }>;
}> = [
  { id: 'discover', label: 'Discover', Icon: Compass },
  { id: 'bookmarks', label: 'Saved', Icon: Bookmark },
  { id: 'offline', label: 'Offline', Icon: Download },
  { id: 'alerts', label: 'Alerts', Icon: Bell },
  { id: 'settings', label: 'Settings', Icon: Settings },
];

export const MobileBottomNav: React.FC<MobileBottomNavProps> = ({
  activeTab,
  onSelectTab,
  unreadAlertsCount,
  offlineCount,
}) => {
  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="fixed bottom-0 left-0 right-0 z-40 border-t border-slate-200 bg-white/95 backdrop-blur-md pb-safe dark:border-slate-800 dark:bg-[#0B0F14]/95 md:hidden"
    >
      <div className="grid h-16 grid-cols-5 items-center">
        {TABS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          const badgeCount =
            id === 'alerts' ? unreadAlertsCount : id === 'offline' ? offlineCount : 0;

          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-h-[44px] flex-col items-center justify-center py-1 transition-colors ${
                isActive
                  ? 'text-[#B31B1B] dark:text-red-400'
                  : 'text-slate-500 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              <div className="relative">
                <Icon className="h-[22px] w-[22px]" aria-hidden="true" />
                {badgeCount > 0 && (
                  <span className="font-mono-code absolute -right-2.5 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-md bg-[#B31B1B] px-1 text-[10px] font-semibold text-white">
                    {badgeCount > 99 ? '99+' : badgeCount}
                  </span>
                )}
              </div>
              <span className="mt-1 text-[11px] font-medium tracking-tight whitespace-nowrap">
                {label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
