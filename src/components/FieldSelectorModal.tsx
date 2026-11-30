import React, { useMemo, useState } from 'react';
import { Check, Plus, Search, X } from 'lucide-react';
import { ARXIV_FIELD_GROUPS } from '../utils/arxivTaxonomy';

interface FieldSelectorModalProps {
  isOpen: boolean;
  selectedFields: string[];
  onApply: (fields: string[]) => void;
  onClose: () => void;
}

export const FieldSelectorModal: React.FC<FieldSelectorModalProps> = ({
  isOpen,
  selectedFields,
  onApply,
  onClose,
}) => {
  const [draft, setDraft] = useState<string[]>(selectedFields);
  const [filterText, setFilterText] = useState('');
  const [customCode, setCustomCode] = useState('');

  React.useEffect(() => {
    if (isOpen) {
      setDraft(selectedFields);
      setFilterText('');
    }
  }, [isOpen, selectedFields]);

  const filteredGroups = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return ARXIV_FIELD_GROUPS;
    return ARXIV_FIELD_GROUPS.map((group) => ({
      ...group,
      fields: group.fields.filter(
        (f) =>
          f.code.toLowerCase().includes(q) ||
          f.name.toLowerCase().includes(q) ||
          group.label.toLowerCase().includes(q)
      ),
    })).filter((g) => g.fields.length > 0);
  }, [filterText]);

  if (!isOpen) return null;

  const toggleField = (code: string) => {
    setDraft((prev) =>
      prev.includes(code) ? prev.filter((item) => item !== code) : [...prev, code]
    );
  };

  const toggleGroup = (codes: string[]) => {
    const allSelected = codes.every((c) => draft.includes(c));
    if (allSelected) {
      setDraft((prev) => prev.filter((c) => !codes.includes(c)));
    } else {
      setDraft((prev) => Array.from(new Set([...prev, ...codes])));
    }
  };

  const handleAddCustom = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = customCode.trim();
    if (!/^[a-z\-]+(\.[a-z\-]+)?$/i.test(cleaned)) return;
    setDraft((prev) => (prev.includes(cleaned) ? prev : [...prev, cleaned]));
    setCustomCode('');
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="field-selector-title"
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/55 p-0 sm:p-4 backdrop-blur-xs"
    >
      <div className="flex h-[88vh] sm:h-[82vh] w-full sm:max-w-2xl flex-col rounded-t-3xl sm:rounded-2xl border border-slate-200 bg-white shadow-2xl dark:border-slate-800 dark:bg-[#131922] overflow-hidden">
        <div className="mx-auto mt-3 h-1.5 w-10 rounded-full bg-slate-300 dark:bg-slate-700 sm:hidden shrink-0" />

        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5 dark:border-slate-800 shrink-0">
          <div>
            <h2 id="field-selector-title" className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Select arXiv Subject Fields
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {draft.length === 0
                ? 'All arXiv archives selected (CS, Physics, Math, Stats, EESS, Bio, Fin, Econ)'
                : `${draft.length} ${draft.length === 1 ? 'field' : 'fields'} selected`}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close field selector"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl text-slate-500 hover:bg-slate-100 dark:text-slate-400 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="border-b border-slate-200 px-5 py-3 space-y-2.5 dark:border-slate-800 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                aria-label="Filter arXiv fields"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Filter fields (e.g. quant-ph, NLP, optimization)..."
                className="h-10 w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm text-slate-900 focus:border-[#B31B1B] focus:outline-none dark:border-slate-700 dark:bg-[#0B0F14] dark:text-slate-100"
              />
            </div>

            <button
              type="button"
              onClick={() => setDraft([])}
              className={`min-h-[40px] rounded-xl px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                draft.length === 0
                  ? 'bg-slate-900 text-white dark:bg-slate-100 dark:text-slate-900'
                  : 'border border-slate-300 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800'
              }`}
            >
              All Fields
            </button>
          </div>

          <form onSubmit={handleAddCustom} className="flex items-center gap-2">
            <input
              type="text"
              aria-label="Add custom arXiv category code"
              value={customCode}
              onChange={(e) => setCustomCode(e.target.value)}
              placeholder="Add custom code (e.g. astro-ph.CO, cs.MA)..."
              className="h-9 flex-1 rounded-lg border border-slate-200 bg-slate-50 px-3 text-xs text-slate-900 focus:border-[#B31B1B] focus:outline-none dark:border-slate-700 dark:bg-[#0B0F14] dark:text-slate-100"
            />
            <button
              type="submit"
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-300 px-3 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add</span>
            </button>
          </form>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-6">
          {filteredGroups.map((group) => {
            const codes = group.fields.map((f) => f.code);
            const allGroupSelected = codes.every((c) => draft.includes(c));
            return (
              <div key={group.id} className="space-y-2.5">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                    {group.label}
                  </h3>
                  <button
                    type="button"
                    onClick={() => toggleGroup(codes)}
                    className="min-h-[32px] px-2 text-xs font-semibold text-[#B31B1B] hover:underline dark:text-red-400"
                  >
                    {allGroupSelected ? 'Clear Group' : 'Select Group'}
                  </button>
                </div>

                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {group.fields.map((field) => {
                    const selected = draft.includes(field.code);
                    return (
                      <button
                        key={field.code}
                        type="button"
                        onClick={() => toggleField(field.code)}
                        aria-pressed={selected}
                        className={`flex min-h-[44px] items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition-colors ${
                          selected
                            ? 'border-[#B31B1B] bg-[#B31B1B]/10 text-slate-900 dark:border-red-400 dark:bg-red-500/15 dark:text-slate-100'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-[#0B0F14] dark:text-slate-300 dark:hover:bg-slate-800/60'
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-mono-code text-xs font-semibold text-[#B31B1B] dark:text-red-400">
                            {field.code}
                          </div>
                          <div className="text-xs truncate">{field.name}</div>
                        </div>
                        {selected && (
                          <Check className="h-4 w-4 text-[#B31B1B] dark:text-red-400 shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-slate-200 px-5 py-3.5 dark:border-slate-800 shrink-0">
          <button
            type="button"
            onClick={() => setDraft([])}
            className="min-h-[44px] px-3 text-xs font-semibold text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100"
          >
            Reset to All Fields
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[44px] rounded-xl border border-slate-300 px-4 text-sm font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={() => {
                onApply(draft);
                onClose();
              }}
              className="min-h-[44px] rounded-xl bg-[#B31B1B] px-5 text-sm font-semibold text-white hover:bg-[#991B1B]"
            >
              Apply Fields
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
