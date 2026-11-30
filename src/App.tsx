import { useCallback, useEffect, useState } from 'react';
import versionData from '../version.json';
import { AlertsView } from './components/AlertsView';
import { AppHeader } from './components/AppHeader';
import { BookmarksView } from './components/BookmarksView';
import { DiscoverView } from './components/DiscoverView';
import { MobileBottomNav } from './components/MobileBottomNav';
import { NewAlertModal } from './components/NewAlertModal';
import { OfflineBanner } from './components/OfflineBanner';
import { OfflineView } from './components/OfflineView';
import { PaperReaderModal } from './components/PaperReaderModal';
import { SettingsView } from './components/SettingsView';
import { useAlerts } from './hooks/useAlerts';
import { useArxivFeed } from './hooks/useArxivFeed';
import { useLibrary } from './hooks/useLibrary';
import type { AppTab, ArxivPaper, ReaderSettings, VersionInfo } from './types/arxiv';
import { loadReaderSettings, saveReaderSettings } from './utils/storage';

const VERSION_INFO: VersionInfo = versionData;

export default function App() {
  const [activeTab, setActiveTab] = useState<AppTab>('discover');
  const [selectedPaper, setSelectedPaper] = useState<ArxivPaper | null>(null);
  const [isNewAlertOpen, setIsNewAlertOpen] = useState(false);
  const [readerSettings, setReaderSettings] = useState<ReaderSettings>(() => loadReaderSettings());

  const feed = useArxivFeed();
  const library = useLibrary();
  const alertsState = useAlerts();

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (readerSettings.appTheme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [readerSettings.appTheme]);

  const updateReaderSettings = useCallback((patch: Partial<ReaderSettings>) => {
    setReaderSettings((prev) => {
      const next = { ...prev, ...patch };
      saveReaderSettings(next);
      return next;
    });
  }, []);

  const handleExportLibrary = useCallback(() => {
    const json = library.exportLibraryJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `arxivlab-library-v${VERSION_INFO.versionName}.json`;
    a.click();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
  }, [library]);

  return (
    <div className="min-h-screen bg-[#F8F9FA] text-slate-900 dark:bg-[#0B0F14] dark:text-slate-100">
      <OfflineBanner />

      <AppHeader
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onCreateAlert={() => setIsNewAlertOpen(true)}
        unreadAlertsCount={alertsState.totalUnreadCount}
        offlineCount={library.offlinePapers.length}
      />

      <main className="mx-auto max-w-7xl px-4 pt-5 pb-24 sm:px-6 md:pb-12">
        {activeTab === 'discover' && (
          <DiscoverView
            feedMode={feed.feedMode}
            onFeedModeChange={feed.setFeedMode}
            announceFilter={feed.announceFilter}
            onAnnounceFilterChange={feed.setAnnounceFilter}
            query={feed.query}
            onQueryChange={feed.setQuery}
            onSubmitSearch={feed.submitSearch}
            selectedFields={feed.selectedFields}
            onApplyFields={feed.setSelectedFields}
            onToggleQuickField={feed.toggleSingleQuickField}
            sortBy={feed.sortBy}
            onSortByChange={feed.setSortBy}
            papers={feed.papers}
            totalResults={feed.totalResults}
            mailingDate={feed.mailingDate}
            loading={feed.loading}
            loadingMore={feed.loadingMore}
            source={feed.source}
            notice={feed.notice}
            onRefresh={feed.refresh}
            onLoadMore={feed.loadMore}
            bookmarkMap={library.bookmarkMap}
            offlineMap={library.offlineMap}
            downloadingIds={library.downloadingIds}
            onOpenPaper={setSelectedPaper}
            onToggleBookmark={(paper) => {
              void library.toggleBookmark(paper);
            }}
            onSaveOffline={(paper) => {
              void library.downloadForOffline(paper);
            }}
          />
        )}

        {activeTab === 'bookmarks' && (
          <BookmarksView
            bookmarks={library.bookmarks}
            collections={library.collections}
            offlineMap={library.offlineMap}
            downloadingIds={library.downloadingIds}
            onOpenPaper={setSelectedPaper}
            onToggleBookmark={(paper) => {
              void library.toggleBookmark(paper);
            }}
            onUpdateBookmark={(paper, patch) => {
              void library.updateBookmark(paper, patch);
            }}
            onCreateCollection={library.createCollection}
            onSaveOffline={(paper) => {
              void library.downloadForOffline(paper);
            }}
            onExploreDiscover={() => setActiveTab('discover')}
          />
        )}

        {activeTab === 'offline' && (
          <OfflineView
            offlinePapers={library.offlinePapers}
            totalOfflineBytes={library.totalOfflineBytes}
            bookmarks={library.bookmarks}
            downloadingIds={library.downloadingIds}
            onOpenPaper={setSelectedPaper}
            onRemoveOffline={(paperId) => {
              void library.removeOfflinePaper(paperId);
            }}
            onSaveOffline={library.downloadForOffline}
            onOpenCachedPdf={library.openOfflinePdf}
            onExploreDiscover={() => setActiveTab('discover')}
          />
        )}

        {activeTab === 'alerts' && (
          <AlertsView
            alerts={alertsState.alerts}
            checkingIds={alertsState.checkingIds}
            checkingAll={alertsState.checkingAll}
            onOpenNewAlert={() => setIsNewAlertOpen(true)}
            onCheckAll={() => {
              void alertsState.checkAllAlerts();
            }}
            onCheckAlert={(alert) => {
              void alertsState.runAlertCheck(alert);
            }}
            onToggleEnabled={(id) => {
              void alertsState.toggleAlertEnabled(id);
            }}
            onMarkRead={(id) => {
              void alertsState.markRead(id);
            }}
            onRemoveAlert={(id) => {
              void alertsState.removeAlert(id);
            }}
            onOpenPaper={setSelectedPaper}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={readerSettings}
            onUpdateSettings={updateReaderSettings}
            versionInfo={VERSION_INFO}
            bookmarksCount={library.bookmarks.length}
            offlineCount={library.offlinePapers.length}
            onExportLibrary={handleExportLibrary}
          />
        )}
      </main>

      <MobileBottomNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        unreadAlertsCount={alertsState.totalUnreadCount}
        offlineCount={library.offlinePapers.length}
      />

      <NewAlertModal
        isOpen={isNewAlertOpen}
        onClose={() => setIsNewAlertOpen(false)}
        onCreate={async (input) => {
          const created = await alertsState.createAlert(input);
          await alertsState.runAlertCheck(created);
          setActiveTab('alerts');
        }}
      />

      <PaperReaderModal
        paper={selectedPaper}
        bookmark={selectedPaper ? library.bookmarkMap.get(selectedPaper.id) : undefined}
        offlinePaper={selectedPaper ? library.offlineMap.get(selectedPaper.id) : undefined}
        isDownloadingOffline={
          selectedPaper ? Boolean(library.downloadingIds[selectedPaper.id]) : false
        }
        collections={library.collections}
        readerSettings={readerSettings}
        onUpdateReaderSettings={updateReaderSettings}
        onClose={() => setSelectedPaper(null)}
        onToggleBookmark={(paper) => {
          void library.toggleBookmark(paper);
        }}
        onUpdateBookmark={(paper, patch) => {
          void library.updateBookmark(paper, patch);
        }}
        onSaveOffline={(paper) => {
          void library.downloadForOffline(paper);
        }}
        onOpenCachedPdf={library.openOfflinePdf}
      />
    </div>
  );
}
