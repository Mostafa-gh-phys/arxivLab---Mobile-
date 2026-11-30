import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { AlertFrequency, ArxivCategory } from '../types/arxiv';
import { ARXIV_FIELD_GROUPS } from '../utils/arxivTaxonomy';

interface NewAlertModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreate: (input: {
    title: string;
    query: string;
    category: ArxivCategory;
    authorFilter: string;
    frequency: AlertFrequency;
  }) => Promise<void>;
}

export const NewAlertModal: React.FC<NewAlertModalProps> = ({ isOpen, onClose, onCreate }) => {
  const [title, setTitle] = useState('');
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ArxivCategory>('cs.AI');
  const [authorFilter, setAuthorFilter] = useState('');
  const [frequency, setFrequency] = useState<AlertFrequency>('daily');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Please enter an alert name.');
      return;
    }
    if (!query.trim() && category === 'all' && !authorFilter.trim()) {
      setError('Provide a keyword query, a specific category, or an author filter.');
      return;
    }

    setError(null);
    setSubmitting(true);
    try {
      await onCreate({
        title,
        query,
        category,
        authorFilter,
        frequency,
      });
      setTitle('');
      setQuery('');
      setAuthorFilter('');
      setCategory('cs.AI');
      setFrequency('daily');
      onClose();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="new-alert-dialog-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 p-0 sm:p-4 backdrop-blur-xs"
    >
      <div className="w-full sm:max-w-lg rounded-t-3xl sm:rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-xl dark:border-slate-800 dark:bg-[#131922] max-h-[90vh] overflow-y-auto">
        <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700 sm:hidden" />

        <div className="flex items-center justify-between">
          <h2
            id="new-alert-dialog-title"
            className="text-lg font-bold text-slate-900 dark:text-slate-100"
          >
            Create Search Alert
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close new alert dialog"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-800 dark:border-red-900/50 dark:bg-red-950/40 dark:text-red-300"
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="alert-title-input"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Alert Title
            </label>
            <input
              id="alert-title-input"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Edge Diffusion Models"
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#B31B1B] focus:outline-none dark:border-slate-700 dark:bg-[#0B0F14] dark:text-slate-100"
            />
          </div>

          <div>
            <label
              htmlFor="alert-query-input"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Keywords or arXiv Query
            </label>
            <input
              id="alert-query-input"
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="e.g., rectified flow distillation"
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#B31B1B] focus:outline-none dark:border-slate-700 dark:bg-[#0B0F14] dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="alert-category-select"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Subject Field
              </label>
              <select
                id="alert-category-select"
                value={category}
                onChange={(e) => setCategory(e.target.value as ArxivCategory)}
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#B31B1B] focus:outline-none dark:border-slate-700 dark:bg-[#0B0F14] dark:text-slate-100"
              >
                <option value="all">All Fields (All Archives)</option>
                {ARXIV_FIELD_GROUPS.map((group) => (
                  <optgroup key={group.id} label={group.label}>
                    {group.fields.map((field) => (
                      <option key={field.code} value={field.code}>
                        {field.code} — {field.name}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="alert-frequency-select"
                className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
              >
                Check Frequency
              </label>
              <select
                id="alert-frequency-select"
                value={frequency}
                onChange={(e) => setFrequency(e.target.value as AlertFrequency)}
                className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3 text-sm text-slate-900 focus:border-[#B31B1B] focus:outline-none dark:border-slate-700 dark:bg-[#0B0F14] dark:text-slate-100"
              >
                <option value="daily">Daily Digest</option>
                <option value="weekly">Weekly Digest</option>
                <option value="manual">Manual Check Only</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="alert-author-input"
              className="block text-xs font-semibold text-slate-700 dark:text-slate-300"
            >
              Author Filter (optional)
            </label>
            <input
              id="alert-author-input"
              type="text"
              value={authorFilter}
              onChange={(e) => setAuthorFilter(e.target.value)}
              placeholder="e.g., Elena Vance"
              className="mt-1.5 h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm text-slate-900 focus:border-[#B31B1B] focus:outline-none dark:border-slate-700 dark:bg-[#0B0F14] dark:text-slate-100"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-slate-300 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="min-h-[44px] rounded-xl bg-[#B31B1B] px-5 text-sm font-semibold text-white hover:bg-[#991B1B] disabled:opacity-60"
            >
              {submitting ? 'Saving...' : 'Save Alert'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
