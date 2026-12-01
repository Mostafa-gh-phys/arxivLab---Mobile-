import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Check,
  CheckCircle2,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Loader2,
  X,
} from 'lucide-react';
import type {
  ArxivPaper,
  OfflinePaper,
  PaperBookmark,
  ReaderFontFamily,
  ReaderFontSize,
  ReaderSettings,
  ReaderSurfaceTheme,
  ReadingCollection,
} from '../types/arxiv';
import { getPdfDownloadHref } from '../utils/arxivClient';
import {
  buildStructuredOfflineSections,
  formatBibTeX,
  formatPaperDate,
} from '../utils/arxivParser';

interface PaperReaderModalProps {
  paper: ArxivPaper | null;
  bookmark: PaperBookmark | undefined;
  offlinePaper: OfflinePaper | undefined;
  isDownloadingOffline: boolean;
  collections: ReadingCollection[];
  readerSettings: ReaderSettings;
  onUpdateReaderSettings: (patch: Partial<ReaderSettings>) => void;
  onClose: () => void;
  onToggleBookmark: (paper: ArxivPaper) => void;
  onUpdateBookmark: (
    paper: ArxivPaper,
    patch: Partial<Pick<PaperBookmark, 'collectionId' | 'isRead' | 'notes'>>
  ) => void;
  onSaveOffline: (paper: ArxivPaper) => void;
  onOpenCachedPdf: (paperId: string) => Promise<string | null>;
}

const FONT_SIZE_MAP: Record<ReaderFontSize, string> = {
  sm: 'text-[14px] leading-relaxed',
  md: 'text-[16px] leading-relaxed',
  lg: 'text-[18px] leading-loose',
  xl: 'text-[20px] leading-loose',
};

const SURFACE_THEME_MAP: Record<ReaderSurfaceTheme, string> = {
  paper: 'bg-white text-slate-900',
  sepia: 'bg-[#F7F1E3] text-[#2C2416]',
  night: 'bg-[#0F141B] text-slate-100',
};

export const PaperReaderModal: React.FC<PaperReaderModalProps> = ({
  paper,
  bookmark,
  offlinePaper,
  isDownloadingOffline,
  collections,
  readerSettings,
  onUpdateReaderSettings,
  onClose,
  onToggleBookmark,
  onUpdateBookmark,
  onSaveOffline,
  onOpenCachedPdf,
}) => {
  const [notesDraft, setNotesDraft] = useState('');
  const [notesSaved, setNotesSaved] = useState(false);
  const [copiedBib, setCopiedBib] = useState(false);

  useEffect(() => {
    setNotesDraft(bookmark?.notes || '');
    setNotesSaved(false);
  }, [paper?.id, bookmark?.notes]);

  if (!paper) return null;

  const sections = offlinePaper?.fullTextSections || buildStructuredOfflineSections(paper);
  const bibtex = offlinePaper?.bibtex || formatBibTeX(paper);
  const surfaceClass = SURFACE_THEME_MAP[readerSettings.surfaceTheme];
  const fontSizeClass = FONT_SIZE_MAP[readerSettings.fontSize];
  const fontFamilyClass =
    readerSettings.fontFamily === 'serif' ? 'font-serif-prose' : 'font-sans';

  const handleSaveNotes = () => {
    onUpdateBookmark(paper, { notes: notesDraft });
    setNotesSaved(true);
    setTimeout(() => setNotesSaved(false), 1800);
  };

  const handleCopyBibTeX = async () => {
    try {
      await navigator.clipboard.writeText(bibtex);
      setCopiedBib(true);
      setTimeout(() => setCopiedBib(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const handleOpenPdf = async () => {
    if (offlinePaper?.hasPdfBlob) {
      const url = await onOpenCachedPdf(paper.id);
      if (url) {
        const a = document.createElement('a');
        a.href = url;
        a.download = `${paper.id}.pdf`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 10000);
        return;
      }
    }
    const a = document.createElement('a');
    a.href = getPdfDownloadHref(paper);
    a.target = '_blank';
    a.rel = 'noreferrer';
    a.download = `${paper.id}.pdf`;
    a.click();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reader-paper-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs sm:p-4"
    >
      <div
        className={`flex h-[95vh] sm:h-[90vh] w-full sm:max-w-4xl flex-col rounded-t-3xl sm:rounded-2xl shadow-2xl overflow-hidden border border-slate-200 dark:border-slate-800 ${surfaceClass}`}
      >
        {/* Top Reader Toolbar */}
        <div className="flex items-center justify-between gap-2 border-b border-black/10 px-3 sm:px-4 py-2.5 shrink-0">
          <div className="flex items-center gap-1.5 min-w-0">
            <button
              type="button"
              onClick={() => onToggleBookmark(paper)}
              aria-pressed={Boolean(bookmark)}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-2.5 sm:px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                bookmark
                  ? 'bg-[#B31B1B] text-white'
                  : 'border border-current/20 hover:bg-black/5'
              }`}
            >
              <Bookmark className={`h-4 w-4 ${bookmark ? 'fill-current' : ''}`} />
              <span>{bookmark ? 'Saved' : 'Save'}</span>
            </button>

            <button
              type="button"
              onClick={() => onSaveOffline(paper)}
              disabled={isDownloadingOffline}
              className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-2.5 sm:px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                offlinePaper
                  ? 'bg-emerald-700 text-white'
                  : 'border border-current/20 hover:bg-black/5'
              }`}
            >
              {isDownloadingOffline ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : offlinePaper ? (
                <Check className="h-4 w-4" />
              ) : (
                <Download className="h-4 w-4" />
              )}
              <span>
                {isDownloadingOffline
                  ? 'Saving...'
                  : offlinePaper
                  ? 'Offline'
                  : 'Cache'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                void handleOpenPdf();
              }}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-current/20 px-2.5 sm:px-3 text-xs font-medium hover:bg-black/5 whitespace-nowrap shrink-0"
            >
              <FileText className="h-4 w-4" />
              <span>{offlinePaper?.hasPdfBlob ? 'PDF' : 'Get PDF'}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close paper reader"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl hover:bg-black/10 shrink-0"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Typography Controls Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-black/10 px-4 py-2 text-xs shrink-0">
          <div className="flex items-center gap-1">
            {(['sm', 'md', 'lg', 'xl'] as ReaderFontSize[]).map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => onUpdateReaderSettings({ fontSize: sz })}
                aria-pressed={readerSettings.fontSize === sz}
                className={`min-h-[34px] min-w-[34px] rounded-lg px-2 font-semibold uppercase ${
                  readerSettings.fontSize === sz
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                {sz}
              </button>
            ))}

            <span aria-hidden="true" className="mx-1 opacity-30">
              |
            </span>

            {(['serif', 'sans'] as ReaderFontFamily[]).map((fam) => (
              <button
                key={fam}
                type="button"
                onClick={() => onUpdateReaderSettings({ fontFamily: fam })}
                aria-pressed={readerSettings.fontFamily === fam}
                className={`min-h-[34px] rounded-lg px-2.5 font-medium capitalize ${
                  readerSettings.fontFamily === fam
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-900'
                    : 'opacity-70 hover:opacity-100'
                }`}
              >
                {fam}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1">
            {(['paper', 'sepia', 'night'] as ReaderSurfaceTheme[]).map((theme) => (
              <button
                key={theme}
                type="button"
                onClick={() => onUpdateReaderSettings({ surfaceTheme: theme })}
                aria-pressed={readerSettings.surfaceTheme === theme}
                className={`min-h-[34px] rounded-lg px-2.5 font-medium capitalize ${
                  readerSettings.surfaceTheme === theme
                    ? 'bg-[#B31B1B] text-white'
                    : 'border border-current/20 opacity-80 hover:opacity-100'
                }`}
              >
                {theme}
              </button>
            ))}
          </div>
        </div>

        {/* Scrollable Reader Content */}
        <div className="flex-1 overflow-y-auto px-5 py-6 sm:px-10 sm:py-8">
          <div className="mx-auto max-w-2xl">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs opacity-75">
              <span className="font-semibold text-[#B31B1B]">{paper.primaryCategory}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono-code">arXiv:{paper.id}</span>
              <span aria-hidden="true">·</span>
              <span>Published {formatPaperDate(paper.published)}</span>
              <span aria-hidden="true">·</span>
              <a
                href={paper.absUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 underline hover:opacity-100"
              >
                <span>arXiv.org</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </div>

            <h2 id="reader-paper-title" className="mt-3 text-2xl sm:text-3xl font-bold leading-tight">
              {paper.title}
            </h2>

            <p className="mt-3 text-sm font-medium opacity-80">{paper.authors.join(', ')}</p>

            {/* Structured Paper Sections */}
            <div className={`mt-8 space-y-6 ${fontFamilyClass} ${fontSizeClass}`}>
              {sections.map((section, idx) => (
                <section key={idx} className="space-y-2">
                  <h3 className="font-sans text-base font-bold tracking-tight opacity-90">
                    {section.heading}
                  </h3>
                  <p className="whitespace-pre-line opacity-90">{section.body}</p>
                </section>
              ))}
            </div>

            {/* Reading Status & Notes */}
            <div className="mt-10 border-t border-current/15 pt-6 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h3 className="text-sm font-bold">Research Notes & Organization</h3>

                <div className="flex items-center gap-2">
                  <select
                    aria-label="Assign paper to collection"
                    value={bookmark?.collectionId || 'reading-list'}
                    onChange={(e) =>
                      onUpdateBookmark(paper, { collectionId: e.target.value })
                    }
                    className="min-h-[40px] rounded-xl border border-current/20 bg-transparent px-3 text-xs font-medium"
                  >
                    {collections.map((c) => (
                      <option key={c.id} value={c.id} className="text-slate-900">
                        {c.name}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() =>
                      onUpdateBookmark(paper, { isRead: !bookmark?.isRead })
                    }
                    className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-3 text-xs font-semibold ${
                      bookmark?.isRead
                        ? 'bg-emerald-700 text-white'
                        : 'border border-current/20 hover:bg-black/5'
                    }`}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>{bookmark?.isRead ? 'Read' : 'Mark Read'}</span>
                  </button>
                </div>
              </div>

              <div>
                <label htmlFor="reader-notes-textarea" className="sr-only">
                  Personal research notes
                </label>
                <textarea
                  id="reader-notes-textarea"
                  rows={4}
                  value={notesDraft}
                  onChange={(e) => setNotesDraft(e.target.value)}
                  placeholder="Write takeaways, equation references, or implementation ideas..."
                  className="w-full rounded-xl border border-current/20 bg-transparent p-3.5 text-sm focus:border-[#B31B1B] focus:outline-none"
                />
                <div className="mt-2 flex items-center justify-between">
                  <span className="text-xs opacity-70">
                    {notesSaved ? 'Notes saved to local library.' : 'Notes persist offline.'}
                  </span>
                  <button
                    type="button"
                    onClick={handleSaveNotes}
                    className="min-h-[40px] rounded-xl bg-slate-900 px-4 text-xs font-semibold text-white hover:bg-slate-800 dark:bg-white dark:text-slate-900"
                  >
                    Save Notes
                  </button>
                </div>
              </div>
            </div>

            {/* BibTeX Citation Block */}
            <div className="mt-8 border-t border-current/15 pt-6">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold">BibTeX Citation</h3>
                <button
                  type="button"
                  onClick={() => {
                    void handleCopyBibTeX();
                  }}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-current/20 px-3 text-xs font-medium hover:bg-black/5"
                >
                  <Copy className="h-3.5 w-3.5" />
                  <span>{copiedBib ? 'Copied' : 'Copy BibTeX'}</span>
                </button>
              </div>
              <pre className="font-mono-code mt-3 overflow-x-auto rounded-xl border border-current/15 bg-black/5 p-4 text-xs leading-relaxed">
                {bibtex}
              </pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
