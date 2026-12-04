import React from 'react';
import { useDraggable } from '@dnd-kit/core';
import { COLUMNS, daysSince, daysUntil, reminderInfo, nextRound, roundLabel, WORK_MODES, JOB_TYPES, labelOf } from './constants.js';

const REMINDER_STYLE = {
  overdue: 'bg-rose-100 text-rose-700 dark:bg-rose-900/50 dark:text-rose-200',
  today: 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200',
  nudge: 'bg-amber-50 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300',
  upcoming: 'bg-slate-100 text-slate-600 dark:bg-slate-700 dark:text-slate-300'
};

const stop = { onPointerDown: (e) => e.stopPropagation(), onClick: (e) => e.stopPropagation() };

export function CardBody({ job, onEdit, onDelete, onToggleStar, onAi, dragging }) {
  const col = COLUMNS.find((c) => c.id === job.status) || COLUMNS[0];
  const reminder = reminderInfo(job);
  const round = nextRound(job);
  const roundDays = round ? daysUntil(round.date) : null;
  const postedDays = job.postedDate ? daysSince(job.postedDate) : null;
  const postedLabel = postedDays == null ? '' : postedDays <= 0 ? 'Posted today' : `Posted ${postedDays}d ago`;
  const days = daysSince(job.dateApplied);
  const ageLabel = days == null ? '' : days === 0 ? 'Today' : `${days}d ago`;
  const meta = [job.location, labelOf(WORK_MODES, job.workMode), labelOf(JOB_TYPES, job.jobType)].filter(Boolean).join(' · ');
  const hasActions = onEdit || onDelete;

  return (
    <div data-testid="job-card"
      className={`group relative rounded-lg border border-l-4 border-slate-200 bg-white p-2.5 shadow-sm transition-shadow hover:shadow-md dark:border-slate-700 dark:bg-slate-800 ${col.accent} ${dragging ? 'rotate-1 shadow-xl' : ''}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold leading-tight text-slate-900 dark:text-slate-100">{job.company}</p>
          <p className="truncate text-[13px] leading-snug text-slate-600 dark:text-slate-300">{job.title}</p>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          {onToggleStar && (
            <button type="button" data-testid="star" aria-pressed={!!job.priority} {...stop}
              aria-label={job.priority ? `Remove priority from ${job.company}` : `Mark ${job.company} as priority`}
              onClick={(e) => { e.stopPropagation(); onToggleStar(job); }}
              className={`text-base leading-none ${job.priority ? 'text-amber-500' : 'text-slate-300 hover:text-amber-400 dark:text-slate-600'}`}>{job.priority ? '★' : '☆'}</button>
          )}
          {!onToggleStar && job.priority && <span className="text-base leading-none text-amber-500">★</span>}
          {job.contactEmail && (
            <a href={`mailto:${job.contactEmail}`} {...stop} aria-label={`Email ${job.contactName || job.contactEmail}`}
              title={`${job.contactName ? job.contactName + ' · ' : ''}${job.contactEmail}`}
              className="rounded bg-slate-200 px-1.5 py-0.5 text-[11px] font-bold text-slate-700 dark:bg-slate-600 dark:text-slate-100">@</a>
          )}
          {job.url && (
            <a href={job.url} target="_blank" rel="noreferrer" {...stop} aria-label={`Open ${job.company} job on LinkedIn`}
              className="rounded bg-[#0A66C2] px-1.5 py-0.5 text-[11px] font-bold text-white">in</a>
          )}
        </div>
      </div>

      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
        {job.resume && <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-700 dark:bg-slate-700 dark:text-slate-200">{job.resume}</span>}
        {postedLabel && <span data-testid="posted" title={`Job posted: ${job.postedDate}`}>{postedLabel}</span>}
        {ageLabel && <span title={`Date applied: ${job.dateApplied}`}>{job.status === 'wishlist' ? 'Added ' : ''}{ageLabel}</span>}
      </div>

      {meta && <p data-testid="meta" className="mt-1 truncate text-xs text-slate-500 dark:text-slate-400">{meta}</p>}

      {(job.tags || []).length > 0 && (
        <div className="mt-1.5 flex flex-wrap gap-1">
          {job.tags.slice(0, 3).map((t) => <span key={t} data-testid="card-tag" className="rounded bg-blue-50 px-1.5 py-0.5 text-[11px] text-blue-700 dark:bg-blue-900/40 dark:text-blue-200">{t}</span>)}
          {job.tags.length > 3 && <span className="text-[11px] text-slate-400" title={job.tags.slice(3).join(', ')}>+{job.tags.length - 3}</span>}
        </div>
      )}

      {(reminder || round || (job.rounds || []).length > 0) && (
        <div className="mt-1.5 flex flex-wrap gap-1.5 text-[11px]">
          {reminder && <span data-testid={`reminder-${reminder.kind}`} className={`rounded px-1.5 py-0.5 font-medium ${REMINDER_STYLE[reminder.kind]}`}>{reminder.label}</span>}
          {round && <span data-testid="next-round" className="rounded bg-violet-100 px-1.5 py-0.5 font-medium text-violet-700 dark:bg-violet-900/50 dark:text-violet-200">{roundLabel(round)} {roundDays === 0 ? 'today' : `in ${roundDays}d`}</span>}
          {!round && (job.rounds || []).length > 0 && <span className="rounded bg-slate-100 px-1.5 py-0.5 text-slate-600 dark:bg-slate-700 dark:text-slate-300">{job.rounds.length} round{job.rounds.length > 1 ? 's' : ''} logged</span>}
        </div>
      )}

      {hasActions && (
        <div className="absolute bottom-1.5 right-1.5 flex gap-1 rounded-md bg-white/95 px-1 text-xs opacity-0 shadow-sm transition-opacity focus-within:opacity-100 group-hover:opacity-100 dark:bg-slate-800/95">
          {onAi && <button type="button" {...stop} data-testid="ai-btn" onClick={(e) => { e.stopPropagation(); onAi(job); }} className="rounded px-1.5 py-0.5 text-violet-600 hover:bg-violet-50 dark:text-violet-300 dark:hover:bg-slate-700">AI</button>}
          <button type="button" {...stop} onClick={(e) => { e.stopPropagation(); onEdit(job); }} className="rounded px-1.5 py-0.5 text-blue-600 hover:bg-blue-50 dark:text-blue-400 dark:hover:bg-slate-700">Edit</button>
          <button type="button" {...stop} onClick={(e) => { e.stopPropagation(); onDelete(job); }} className="rounded px-1.5 py-0.5 text-rose-600 hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-slate-700">Delete</button>
        </div>
      )}
    </div>
  );
}

export default function JobCard({ job, onEdit, onDelete, onToggleStar, onAi }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: job.id });
  return (
    <div ref={setNodeRef} {...listeners} {...attributes} onClick={() => onEdit(job)} title="Click to edit · drag to move"
      className={`cursor-grab touch-none rounded-lg ${isDragging ? 'opacity-30' : ''}`}>
      <CardBody job={job} onEdit={onEdit} onDelete={onDelete} onToggleStar={onToggleStar} onAi={onAi} />
    </div>
  );
}
