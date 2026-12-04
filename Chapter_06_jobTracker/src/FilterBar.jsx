import React from 'react';
import { WORK_MODES, JOB_TYPES } from './constants.js';

export const NO_FILTERS = { resume: '', workMode: '', jobType: '', tag: '', starred: false, overdue: false };
export const activeFilterCount = (f) => Object.entries(f).filter(([, v]) => v !== '' && v !== false).length;

const sel = 'rounded-md border border-slate-300 bg-white px-2 py-1 text-sm text-slate-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200';

export default function FilterBar({ filters, setFilters, resumes, tags, shown, total }) {
  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }));
  const n = activeFilterCount(filters);
  return (
    <div data-testid="filter-bar" className="flex flex-wrap items-center gap-2 border-b border-slate-200 px-4 py-2 text-sm dark:border-slate-800">
      <span className="text-xs font-semibold uppercase tracking-wide text-slate-500">Filters</span>
      <select aria-label="Filter by resume" className={sel} value={filters.resume} onChange={set('resume')}>
        <option value="">All resumes</option>
        {resumes.map((r) => <option key={r} value={r}>{r}</option>)}
        <option value="__none__">No resume</option>
      </select>
      <select aria-label="Filter by work mode" className={sel} value={filters.workMode} onChange={set('workMode')}>
        <option value="">Any work mode</option>
        {WORK_MODES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
      </select>
      <select aria-label="Filter by job type" className={sel} value={filters.jobType} onChange={set('jobType')}>
        <option value="">Any job type</option>
        {JOB_TYPES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
      </select>
      <select aria-label="Filter by tag" className={sel} value={filters.tag} onChange={set('tag')}>
        <option value="">Any tag</option>
        {tags.map((t) => <option key={t} value={t}>{t}</option>)}
      </select>
      <label className="flex items-center gap-1 text-slate-700 dark:text-slate-200"><input type="checkbox" checked={filters.starred} onChange={set('starred')} /> Starred only</label>
      <label className="flex items-center gap-1 text-slate-700 dark:text-slate-200"><input type="checkbox" checked={filters.overdue} onChange={set('overdue')} /> Overdue follow-up</label>
      {n > 0 && <button onClick={() => setFilters(NO_FILTERS)} className="rounded-md px-2 py-1 text-blue-600 hover:underline dark:text-blue-400">Clear filters ({n})</button>}
      {(n > 0 || shown !== total) && <span data-testid="filter-summary" className="ml-auto text-xs text-slate-500">Showing {shown} of {total} jobs</span>}
    </div>
  );
}
