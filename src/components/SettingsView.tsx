import React from 'react';
import { Download, Moon, Smartphone, Sun } from 'lucide-react';
import type { ReaderSettings, VersionInfo } from '../types/arxiv';
import { formatApkArtifactName } from '../utils/versioning';
import { PWAInstallButton } from './PWAInstallButton';

interface SettingsViewProps {
  settings: ReaderSettings;
  onUpdateSettings: (patch: Partial<ReaderSettings>) => void;
  versionInfo: VersionInfo;
  bookmarksCount: number;
  offlineCount: number;
  onExportLibrary: () => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
  versionInfo,
  bookmarksCount,
  offlineCount,
  onExportLibrary,
}) => {
  const sampleApkName = formatApkArtifactName(
    versionInfo.versionName,
    versionInfo.versionCode,
    'release-signed'
  );

  return (
    <section aria-label="Settings and Android build configuration" className="space-y-6 max-w-3xl">
      <div>
        <h2 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Settings & Android Release
        </h2>
        <p className="mt-0.5 text-sm text-slate-600 dark:text-slate-400">
          Customize reading appearance, export your research library, and manage Android APK builds.
        </p>
      </div>

      {/* Appearance & Reader Defaults */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-5 dark:border-slate-800 dark:bg-[#131922]">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              App Theme
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Switch between crisp daylight and low-glare night reading.
            </p>
          </div>

          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-50 p-1 dark:border-slate-700 dark:bg-[#0B0F14] self-start">
            <button
              type="button"
              onClick={() => onUpdateSettings({ appTheme: 'light' })}
              aria-pressed={settings.appTheme === 'light'}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors ${
                settings.appTheme === 'light'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Sun className="h-4 w-4" aria-hidden="true" />
              <span>Light</span>
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ appTheme: 'dark' })}
              aria-pressed={settings.appTheme === 'dark'}
              className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3.5 text-xs font-semibold transition-colors ${
                settings.appTheme === 'dark'
                  ? 'bg-slate-800 text-white shadow-xs'
                  : 'text-slate-600 dark:text-slate-400'
              }`}
            >
              <Moon className="h-4 w-4" aria-hidden="true" />
              <span>Dark</span>
            </button>
          </div>
        </div>

        <div className="border-t border-slate-100 pt-4 dark:border-slate-800 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Library Backup
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {bookmarksCount} bookmarks and {offlineCount} offline cached papers stored locally.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={onExportLibrary}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-slate-300 bg-white px-4 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#0B0F14] dark:text-slate-100 dark:hover:bg-slate-800"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Export Library JSON</span>
            </button>
          </div>
        </div>
      </div>

      {/* Android APK & GitHub Actions Versioning */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4 dark:border-slate-800 dark:bg-[#131922]">
        <div className="flex items-start gap-3">
          <Smartphone className="h-5 w-5 text-[#B31B1B] dark:text-red-400 mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Android Installer (APK) & Version Numbering
            </h3>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              Packaged with Capacitor and automated via GitHub Actions to generate versioned Android APK installers.
            </p>
          </div>
        </div>

        <dl className="grid grid-cols-1 gap-3 border-t border-slate-100 pt-4 sm:grid-cols-2 dark:border-slate-800">
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">Version Name</dt>
            <dd className="font-mono-code mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
              v{versionInfo.versionName}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">Android Version Code</dt>
            <dd className="font-mono-code mt-0.5 text-sm font-semibold text-slate-900 dark:text-slate-100">
              {versionInfo.versionCode}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">Application ID</dt>
            <dd className="font-mono-code mt-0.5 text-sm font-medium text-slate-900 dark:text-slate-100">
              {versionInfo.appId}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500 dark:text-slate-400">Release Installer Filename</dt>
            <dd className="font-mono-code mt-0.5 text-xs font-medium text-slate-900 dark:text-slate-100 break-all">
              {sampleApkName}
            </dd>
          </div>
        </dl>

        <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-700 dark:border-slate-800 dark:bg-[#0B0F14] dark:text-slate-300 space-y-1.5">
          <div className="font-semibold text-slate-900 dark:text-slate-100">
            GitHub Actions Workflow
          </div>
          <p>
            Push to <span className="font-mono-code">main</span>, push a tag like{' '}
            <span className="font-mono-code">v1.0.1</span>, or click{' '}
            <span className="font-mono-code">Run workflow</span> in GitHub Actions to generate a
            versioned Android <span className="font-mono-code">.apk</span> installer automatically.
          </p>
        </div>
      </div>
    </section>
  );
};
