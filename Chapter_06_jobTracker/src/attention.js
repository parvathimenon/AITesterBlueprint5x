import { reminderInfo, nextRound, roundLabel, daysUntil } from './constants.js';

// Things that need action: overdue / due-today follow-ups, stale "Applied" nudges, and interviews within 7 days.
export function buildAttention(jobs) {
  const items = [];
  for (const j of jobs) {
    const r = reminderInfo(j);
    if (r && r.kind !== 'upcoming') items.push({ job: j, label: r.label, kind: r.kind, rank: r.rank, sort: r.sort });
    const nr = nextRound(j);
    if (nr && daysUntil(nr.date) <= 7 && j.status !== 'rejected') {
      const d = daysUntil(nr.date);
      items.push({ job: j, label: `${roundLabel(nr)} ${d === 0 ? 'today' : `in ${d}d`}`, kind: 'interview', rank: 2, sort: d });
    }
  }
  return items.sort((x, y) => x.rank - y.rank || x.sort - y.sort || x.job.company.localeCompare(y.job.company));
}

// Every upcoming interview round (today or later), soonest first.
export function upcomingRounds(jobs) {
  const out = [];
  for (const j of jobs) {
    if (j.status === 'rejected') continue;
    for (const [i, r] of (j.rounds || []).entries()) {
      if (r.date && daysUntil(r.date) >= 0) out.push({ job: j, round: { ...r, index: i }, days: daysUntil(r.date) });
    }
  }
  return out.sort((a, b) => a.days - b.days || a.job.company.localeCompare(b.job.company));
}
