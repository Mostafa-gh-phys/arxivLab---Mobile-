export type ArxivCategory = 'all' | (string & {});

export type ArxivSortBy = 'submittedDate' | 'lastUpdatedDate' | 'relevance';

export type AnnounceType = 'new' | 'cross' | 'replace' | 'replace-cross';

export type FeedMode = 'mailing' | 'archive';

export interface ArxivFieldOption {
  code: string;
  name: string;
}

export interface ArxivFieldGroup {
  id: string;
  label: string;
  archiveCode: string;
  fields: ArxivFieldOption[];
}

export interface ArxivPaper {
  id: string;
  version: string;
  title: string;
  summary: string;
  authors: string[];
  primaryCategory: string;
  categories: string[];
  published: string;
  updated: string;
  pdfUrl: string;
  absUrl: string;
  announceType?: AnnounceType;
  comment?: string;
  doi?: string;
  journalRef?: string;
}

export interface PaperBookmark {
  paper: ArxivPaper;
  savedAt: string;
  collectionId: string;
  isRead: boolean;
  notes: string;
}

export interface ReadingCollection {
  id: string;
  name: string;
  createdAt: string;
}

export interface OfflinePaper {
  id: string;
  paper: ArxivPaper;
  fullTextSections: Array<{ heading: string; body: string }>;
  bibtex: string;
  hasPdfBlob: boolean;
  sizeBytes: number;
  cachedAt: string;
  sourceType: 'html-parsed' | 'abstract-structured';
}

export type AlertFrequency = 'daily' | 'weekly' | 'manual';

export interface SearchAlert {
  id: string;
  title: string;
  query: string;
  category: ArxivCategory;
  authorFilter: string;
  frequency: AlertFrequency;
  enabled: boolean;
  createdAt: string;
  lastCheckedAt: string | null;
  seenPaperIds: string[];
  matchedPapers: ArxivPaper[];
  unreadCount: number;
}

export type ReaderFontSize = 'sm' | 'md' | 'lg' | 'xl';
export type ReaderFontFamily = 'serif' | 'sans';
export type ReaderSurfaceTheme = 'paper' | 'sepia' | 'night';
export type AppThemeMode = 'light' | 'dark';

export interface ReaderSettings {
  fontSize: ReaderFontSize;
  fontFamily: ReaderFontFamily;
  surfaceTheme: ReaderSurfaceTheme;
  appTheme: AppThemeMode;
}

export type AppTab = 'discover' | 'bookmarks' | 'offline' | 'alerts' | 'settings';

export interface VersionInfo {
  versionName: string;
  versionCode: number;
  appId: string;
  appName: string;
}
