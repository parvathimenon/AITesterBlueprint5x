export const COLUMNS = [
  { id: 'wishlist', title: 'Wishlist', hint: "Saved, not applied yet", accent: 'border-l-slate-400', dot: 'bg-slate-400' },
  { id: 'applied', title: 'Applied', hint: 'Application submitted', accent: 'border-l-blue-500', dot: 'bg-blue-500' },
  { id: 'followup', title: 'Follow-up', hint: 'Followed up with recruiter / referral', accent: 'border-l-amber-500', dot: 'bg-amber-500' },
  { id: 'interview', title: 'Interview', hint: 'In interview rounds', accent: 'border-l-violet-500', dot: 'bg-violet-500' },
  { id: 'offer', title: 'Offer', hint: 'Received an offer', accent: 'border-l-emerald-500', dot: 'bg-emerald-500' },
  { id: 'rejected', title: 'Rejected', hint: 'Got a rejection', accent: 'border-l-rose-500', dot: 'bg-rose-500' }
];

export const todayStr = () => {
  const d = new Date();
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
};

// Whole days between a YYYY-MM-DD date and today (local time).
export function daysSince(dateStr) {
  if (!dateStr) return null;
  const [y, m, d] = dateStr.split('-').map(Number);
  const then = new Date(y, m - 1, d);
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((today - then) / 86400000);
}

export const addDays = (dateStr, n) => {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d + n);
  const p = (x) => String(x).padStart(2, '0');
  return `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}`;
};

// Days from today until a YYYY-MM-DD date (negative = in the past).
export const daysUntil = (dateStr) => (dateStr ? -daysSince(dateStr) : null);

export const NUDGE_AFTER_DAYS = 7;
export const FINISHED = ['offer', 'rejected'];

// Reminder shown on a card: follow-up date state, or a nudge for stale "Applied" jobs.
export function reminderInfo(job) {
  if (FINISHED.includes(job.status)) return null;
  if (job.followUpDate) {
    const d = daysUntil(job.followUpDate);
    if (d < 0) return { kind: 'overdue', label: `Follow-up overdue ${-d}d`, rank: 0, sort: d };
    if (d === 0) return { kind: 'today', label: 'Follow up today', rank: 1, sort: 0 };
    return { kind: 'upcoming', label: `Follow-up in ${d}d`, rank: 9, sort: d };
  }
  if (job.status === 'applied') {
    const a = daysSince(job.dateApplied);
    if (a != null && a >= NUDGE_AFTER_DAYS) return { kind: 'nudge', label: `Applied ${a}d ago · follow up?`, rank: 3, sort: -a };
  }
  return null;
}

// Earliest interview round dated today or later.
export function nextRound(job) {
  const upcoming = (job.rounds || []).map((r, i) => ({ ...r, index: i })).filter((r) => r.date && daysUntil(r.date) >= 0);
  upcoming.sort((a, b) => a.date.localeCompare(b.date));
  return upcoming[0] || null;
}

export const roundLabel = (r) => (r.name && r.name.trim()) || `Round ${r.index + 1}`;

// Local YYYY-MM-DD for a timestamp, and whole days between two YYYY-MM-DD dates (b - a).
export function dateOfTs(ts) {
  const d = new Date(ts);
  const p = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}
export function daysBetween(a, b) {
  const [y1, m1, d1] = a.split('-').map(Number);
  const [y2, m2, d2] = b.split('-').map(Number);
  return Math.round((new Date(y2, m2 - 1, d2) - new Date(y1, m1 - 1, d1)) / 86400000);
}

// Record a history entry on creation and whenever the status actually changes.
// A card that predates history gets a seed entry (its old status, timed from creation) the first time it moves;
// a card that is only edited, not moved, never gets an invented entry.
export function withStatusHistory(prev, next) {
  let hist = next.statusHistory || prev?.statusHistory || [];
  if (!prev) return { ...next, statusHistory: [...hist, { status: next.status, at: Date.now() }] };
  if (prev.status === next.status) return { ...next, statusHistory: hist };
  if (hist.length === 0) hist = [{ status: prev.status, at: prev.createdAt || Date.now(), approx: true }];
  return { ...next, statusHistory: [...hist, { status: next.status, at: Date.now() }] };
}

export const WORK_MODES = [{ id: 'remote', label: 'Remote' }, { id: 'hybrid', label: 'Hybrid' }, { id: 'onsite', label: 'Onsite' }];
export const JOB_TYPES = [{ id: 'full-time', label: 'Full-time' }, { id: 'part-time', label: 'Part-time' }, { id: 'contract', label: 'Contract' }, { id: 'internship', label: 'Internship' }];
export const labelOf = (list, id) => list.find((x) => x.id === id)?.label || '';
export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Trim, drop empties, de-duplicate case-insensitively (keeps first spelling), cap length.
export function cleanTags(list) {
  const seen = new Set();
  const out = [];
  for (const t of list || []) {
    const v = String(t).trim().slice(0, 30);
    if (v && !seen.has(v.toLowerCase())) { seen.add(v.toLowerCase()); out.push(v); }
  }
  return out;
}
