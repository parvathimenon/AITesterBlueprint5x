import { todayStr, addDays, roundLabel, FINISHED } from './constants.js';

export const KINDS = [
  { id: 'interview', label: 'Interviews', chip: 'bg-violet-100 text-violet-800 dark:bg-violet-900/50 dark:text-violet-200', dot: 'bg-violet-400' },
  { id: 'followup', label: 'Follow-ups', chip: 'bg-amber-100 text-amber-800 dark:bg-amber-900/50 dark:text-amber-200', dot: 'bg-amber-400' },
  { id: 'applied', label: 'Applications', chip: 'bg-slate-200 text-slate-700 dark:bg-slate-700 dark:text-slate-200', dot: 'bg-slate-400' }
];
const ORDER = { interview: 0, followup: 1, applied: 2 };

// Calendar events derived from the jobs. Dates only (no times are stored, so none are invented).
export function buildEvents(jobs, today = todayStr()) {
  const ev = [];
  for (const j of jobs) {
    (j.rounds || []).forEach((r, i) => {
      if (!r.date) return;
      if (j.status === 'rejected' && r.date >= today) return; // a future round on a rejected job is stale
      ev.push({ id: `interview-${j.id}-${r.id || i}`, kind: 'interview', date: r.date, title: `${roundLabel({ ...r, index: i })} · ${j.company}`, job: j, round: { ...r, index: i } });
    });
    if (j.followUpDate && !FINISHED.includes(j.status)) {
      ev.push({ id: `followup-${j.id}`, kind: 'followup', date: j.followUpDate, title: `Follow up · ${j.company}`, job: j, overdue: j.followUpDate < today });
    }
    if (j.status !== 'wishlist' && j.dateApplied) {
      ev.push({ id: `applied-${j.id}`, kind: 'applied', date: j.dateApplied, title: `Applied · ${j.company}`, job: j });
    }
  }
  return ev.sort((a, b) => a.date.localeCompare(b.date) || ORDER[a.kind] - ORDER[b.kind] || a.title.localeCompare(b.title));
}

// ---------- iCalendar (RFC 5545) ----------
const esc = (s) => String(s).replace(/\\/g, '\\\\').replace(/;/g, '\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');
const enc = new TextEncoder();

// Fold to at most 75 octets per line (UTF-8 aware), continuation lines start with one space.
export function foldLine(line) {
  const out = [];
  let cur = '', bytes = 0, limit = 75;
  for (const ch of line) {
    const b = enc.encode(ch).length;
    if (bytes + b > limit) { out.push(cur); cur = ''; bytes = 0; limit = 74; }
    cur += ch; bytes += b;
  }
  out.push(cur);
  return out.join('\r\n ');
}

const d8 = (s) => s.replace(/-/g, '');
const stamp = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
const uid = (id) => `${id.replace(/[^A-Za-z0-9_.-]/g, '')}@job-tracker`;

function summary(ev) {
  const j = ev.job;
  if (ev.kind === 'interview') return `Interview: ${roundLabel(ev.round)} - ${j.company}`;
  if (ev.kind === 'followup') return `Follow up: ${j.company} (${j.title})`;
  return `Applied: ${j.company} - ${j.title}`;
}

function description(ev) {
  const j = ev.job;
  const lines = [`Role: ${j.title}`, `Company: ${j.company}`];
  if (ev.round) {
    if (ev.round.interviewer) lines.push(`Interviewer(s): ${ev.round.interviewer}`);
    if (ev.round.prep) lines.push(`Prep notes: ${ev.round.prep}`);
  }
  if (j.contactName || j.contactEmail) lines.push(`Contact: ${[j.contactName, j.contactEmail].filter(Boolean).join(' ')}`);
  if (j.url) lines.push(`Job link: ${j.url}`);
  lines.push('Exported from Job Tracker');
  return lines.join('\n');
}

export function buildIcs(events, { alarms = true, now = new Date() } = {}) {
  const out = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Job Tracker//Calendar Export//EN', 'CALSCALE:GREGORIAN', 'X-WR-CALNAME:Job Tracker'];
  for (const ev of events) {
    out.push('BEGIN:VEVENT', `UID:${uid(ev.id)}`, `DTSTAMP:${stamp(now)}`,
      `DTSTART;VALUE=DATE:${d8(ev.date)}`, `DTEND;VALUE=DATE:${d8(addDays(ev.date, 1))}`,
      `SUMMARY:${esc(summary(ev))}`, `DESCRIPTION:${esc(description(ev))}`,
      `CATEGORIES:${ev.kind === 'interview' ? 'Interview' : ev.kind === 'followup' ? 'Follow-up' : 'Application'}`, 'TRANSP:TRANSPARENT');
    if (alarms && ev.kind !== 'applied') {
      // all-day events start at 00:00, so -PT15H is 09:00 the day before and PT9H is 09:00 on the day
      out.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(summary(ev))}`, `TRIGGER:${ev.kind === 'interview' ? '-PT15H' : 'PT9H'}`, 'END:VALARM');
    }
    out.push('END:VEVENT');
  }
  out.push('END:VCALENDAR');
  return out.map(foldLine).join('\r\n') + '\r\n';
}

export function downloadIcs(text, filename) {
  const blob = new Blob([text], { type: 'text/calendar;charset=utf-8' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

// ---------- month grid ----------
const p2 = (n) => String(n).padStart(2, '0');
export const fmtDate = (d) => `${d.getFullYear()}-${p2(d.getMonth() + 1)}-${p2(d.getDate())}`;

// 0 = Sunday … 6 = Saturday, from the browser's locale (falls back to Monday).
export function firstDayOfWeek() {
  try {
    const loc = new Intl.Locale(navigator.language);
    const info = loc.getWeekInfo ? loc.getWeekInfo() : loc.weekInfo;
    if (info?.firstDay) return info.firstDay % 7;
  } catch { /* ignore */ }
  return 1;
}

export function monthGrid(year, month, firstDay) {
  const first = new Date(year, month, 1);
  const offset = (first.getDay() - firstDay + 7) % 7;
  const days = new Date(year, month + 1, 0).getDate();
  const total = Math.ceil((offset + days) / 7) * 7;
  return Array.from({ length: total }, (_, i) => {
    const d = new Date(year, month, 1 - offset + i);
    return { date: fmtDate(d), day: d.getDate(), inMonth: d.getMonth() === month };
  });
}
