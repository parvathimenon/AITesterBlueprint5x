import React, { useMemo, useState } from 'react';
import Icon from './Icons.jsx';
import { todayStr } from './constants.js';
import { KINDS, buildEvents, buildIcs, downloadIcs, firstDayOfWeek, monthGrid } from './calendar.js';

const btn = 'inline-flex cursor-pointer items-center whitespace-nowrap rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800';
const MAX_PER_DAY = 3;

export default function Calendar({ jobs, onOpenJob }) {
  const today = todayStr();
  const [ty, tm] = today.split('-').map(Number);
  const [cursor, setCursor] = useState({ y: ty, m: tm - 1 });
  const [show, setShow] = useState({ interview: true, followup: true, applied: false });
  const [alarms, setAlarms] = useState(true);
  const [expanded, setExpanded] = useState(null);
  const first = useMemo(firstDayOfWeek, []);

  const all = useMemo(() => buildEvents(jobs, today), [jobs, today]);
  const shown = useMemo(() => all.filter((e) => show[e.kind]), [all, show]);
  const byDate = useMemo(() => { const m = {}; for (const e of shown) (m[e.date] ||= []).push(e); return m; }, [shown]);
  const grid = useMemo(() => monthGrid(cursor.y, cursor.m, first), [cursor, first]);
  const upcoming = useMemo(() => shown.filter((e) => e.date >= today), [shown, today]);
  const monthPrefix = `${cursor.y}-${String(cursor.m + 1).padStart(2, '0')}`;
  const monthEvents = shown.filter((e) => e.date.startsWith(monthPrefix));

  const weekdays = useMemo(() => {
    const ref = new Date(2023, 0, 1 + first); // 1 Jan 2023 was a Sunday
    return Array.from({ length: 7 }, (_, i) => new Date(ref.getFullYear(), ref.getMonth(), ref.getDate() + i).toLocaleDateString(undefined, { weekday: 'short' }));
  }, [first]);
  const title = new Date(cursor.y, cursor.m, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
  const move = (n) => { setExpanded(null); setCursor(({ y, m }) => { const d = new Date(y, m + n, 1); return { y: d.getFullYear(), m: d.getMonth() }; }); };
  const kind = (id) => KINDS.find((k) => k.id === id);

  function exportIcs() {
    downloadIcs(buildIcs(upcoming, { alarms }), `job-tracker-${today}.ics`);
  }

  const chip = (e, tid = 'cal-event') => (
    <button key={e.id} type="button" onClick={() => onOpenJob(e.job)} data-testid={tid} data-kind={e.kind} data-date={e.date} title={`${e.title}${e.overdue ? ' (overdue)' : ''}`}
      className={`block w-full truncate rounded-md px-1.5 py-0.5 text-left text-[11px] font-medium leading-4 hover:brightness-95 ${e.overdue ? 'bg-rose-100 text-rose-800 dark:bg-rose-900/50 dark:text-rose-200' : kind(e.kind).chip}`}>
      {e.title}
    </button>
  );

  return (
    <div className="mx-auto max-w-[1280px] space-y-4" data-testid="calendar">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <button type="button" className={btn + ' h-9 w-9 justify-center px-0'} onClick={() => move(-1)} aria-label="Previous month"><span aria-hidden>‹</span></button>
          <button type="button" className={btn + ' h-9 w-9 justify-center px-0'} onClick={() => move(1)} aria-label="Next month"><span aria-hidden>›</span></button>
          <button type="button" className={btn} onClick={() => { setExpanded(null); setCursor({ y: ty, m: tm - 1 }); }}>Today</button>
          <h2 className="font-display ml-2 text-2xl font-medium text-slate-900 md:text-3xl dark:text-slate-50" data-testid="cal-title">{title}</h2>
        </div>
        <fieldset className="flex flex-wrap items-center gap-2 text-sm">
          <legend className="sr-only">Show on calendar</legend>
          {KINDS.map((k) => (
            <label key={k.id} className={`flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1 ${show[k.id] ? 'border-[#f08a74]/60 bg-[#f08a74]/10 text-slate-800 dark:text-slate-100' : 'border-slate-300 text-slate-500 dark:border-slate-700'}`}>
              <input type="checkbox" className="sr-only" checked={show[k.id]} onChange={(e) => setShow((s) => ({ ...s, [k.id]: e.target.checked }))} aria-label={k.label} />
              <span className={`h-2.5 w-2.5 rounded-full ${k.dot}`} />{k.label}
            </label>
          ))}
        </fieldset>
      </div>

      {/* month grid (tablet and up) */}
      <div className="hidden overflow-hidden rounded-3xl border border-slate-200 bg-white md:block dark:border-slate-700/60 dark:bg-slate-900/80" role="grid" aria-label={title}>
        <div className="grid grid-cols-7 border-b border-slate-200 text-center text-xs font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-700/60" role="row">
          {weekdays.map((w) => <div key={w} className="py-2" role="columnheader" data-testid="cal-weekday">{w}</div>)}
        </div>
        <div className="grid grid-cols-7">
          {grid.map((c, i) => {
            const evs = byDate[c.date] || [];
            const open = expanded === c.date;
            const visible = open ? evs : evs.slice(0, MAX_PER_DAY);
            const isToday = c.date === today;
            return (
              <div key={c.date} role="gridcell" data-testid={`day-${c.date}`} className={`min-h-[104px] border-slate-100 p-1.5 dark:border-slate-800 ${i % 7 ? 'border-l' : ''} ${i >= 7 ? 'border-t' : ''} ${c.inMonth ? '' : 'bg-slate-50/60 dark:bg-slate-950/40'}`}>
                <div className="mb-1 flex justify-end">
                  <span data-testid={isToday ? 'cal-today' : undefined} className={`flex h-6 min-w-6 items-center justify-center rounded-full px-1 text-xs ${isToday ? 'bg-gradient-to-br from-[#f7a08b] to-[#dc5a42] font-semibold text-white' : c.inMonth ? 'text-slate-700 dark:text-slate-200' : 'text-slate-400 dark:text-slate-600'}`}>{c.day}</span>
                </div>
                <div className="space-y-1">
                  {visible.map((e) => chip(e))}
                  {evs.length > MAX_PER_DAY && (
                    <button type="button" onClick={() => setExpanded(open ? null : c.date)} data-testid="cal-more" className="w-full rounded-md px-1 text-left text-[11px] text-slate-500 hover:underline">{open ? 'Show less' : `+${evs.length - MAX_PER_DAY} more`}</button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* agenda list (phones) */}
      <div className="space-y-2 md:hidden" data-testid="cal-agenda">
        {monthEvents.length === 0 && <p className="rounded-2xl border border-slate-200 p-4 text-sm text-slate-500 dark:border-slate-700/60">Nothing scheduled in {title}.</p>}
        {monthEvents.map((e) => (
          <div key={e.id} className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-3 text-sm dark:border-slate-700/60 dark:bg-slate-900/80">
            <span className="w-14 shrink-0 text-xs font-semibold text-slate-500">{new Date(e.date + 'T00:00').toLocaleDateString(undefined, { day: 'numeric', month: 'short' })}</span>
            <span className="min-w-0 flex-1">{chip(e, 'agenda-event')}</span>
          </div>
        ))}
      </div>

      {shown.length === 0 && (
        <p className="rounded-2xl border border-dashed border-slate-300 p-4 text-center text-sm text-slate-500 dark:border-slate-700" data-testid="cal-empty">
          Nothing to show yet. Add a follow-up date or interview rounds to a job and they appear here.
        </p>
      )}

      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 px-4 py-3 dark:border-slate-700/60" data-testid="cal-export">
        <div className="max-w-2xl text-xs text-slate-500 dark:text-slate-400">
          <p className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-200"><Icon name="calendar" size={16} /> Add to your own calendar</p>
          <p className="mt-1">Exports upcoming events (today onward) as an .ics file for Google Calendar, Apple Calendar or Outlook. Events are all-day because no times are stored. Each event has a fixed ID, so most calendar apps update it instead of duplicating it if you import again. Overdue follow-ups and past events are not exported.</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex cursor-pointer items-center gap-2 text-sm text-slate-700 dark:text-slate-200"><input type="checkbox" checked={alarms} onChange={(e) => setAlarms(e.target.checked)} /> Include reminder alarms</label>
          <button type="button" onClick={exportIcs} disabled={upcoming.length === 0} data-testid="cal-export-btn"
            className="whitespace-nowrap rounded-xl bg-blue-600 px-3.5 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700">
            Export {upcoming.length} upcoming event{upcoming.length === 1 ? '' : 's'} (.ics)
          </button>
        </div>
      </section>
    </div>
  );
}
