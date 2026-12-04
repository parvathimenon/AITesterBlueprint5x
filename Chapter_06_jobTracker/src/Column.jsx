import React from 'react';
import { useDroppable } from '@dnd-kit/core';
import JobCard from './JobCard.jsx';

export default function Column({ col, jobs, onAdd, onEdit, onDelete, onToggleStar, onAi }) {
  const { setNodeRef, isOver } = useDroppable({ id: col.id });
  return (
    <section aria-label={col.title} data-testid={`column-${col.id}`}
      className={`flex h-full min-w-[180px] flex-1 basis-0 flex-col rounded-xl border bg-slate-100/80 transition-colors dark:bg-slate-900/70 ${isOver ? 'border-blue-500 bg-blue-50 dark:bg-blue-950/30' : 'border-transparent dark:border-slate-800'}`}>
      <header className="flex items-center justify-between px-3 pb-1 pt-3" title={col.hint}>
        <div className="flex items-center gap-2">
          <span className={`h-2.5 w-2.5 rounded-full ${col.dot}`} />
          <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-600 dark:text-slate-300">{col.title}</h2>
          <span data-testid={`count-${col.id}`} className="rounded-full bg-white px-2 text-xs font-medium text-slate-600 shadow-sm dark:bg-slate-800 dark:text-slate-300">{jobs.length}</span>
        </div>
        <button type="button" onClick={() => onAdd(col.id)} aria-label={`Add job to ${col.title}`}
          className="flex h-6 w-6 items-center justify-center rounded-md text-lg leading-none text-slate-500 hover:bg-white hover:text-slate-800 dark:hover:bg-slate-800 dark:hover:text-slate-100">+</button>
      </header>
      <div ref={setNodeRef} className="thin-scroll flex-1 space-y-2 overflow-y-auto px-2 pb-3 pt-1">
        {jobs.map((j) => <JobCard key={j.id} job={j} onEdit={onEdit} onDelete={onDelete} onToggleStar={onToggleStar} onAi={onAi} />)}
        {jobs.length === 0 && (
          <button type="button" onClick={() => onAdd(col.id)} className="w-full rounded-lg border border-dashed border-slate-300 px-2 py-6 text-center text-xs text-slate-400 hover:border-slate-400 hover:text-slate-500 dark:border-slate-700 dark:hover:border-slate-500">
            + Add a job
          </button>
        )}
      </div>
    </section>
  );
}
