import { dateOfTs, daysBetween, todayStr } from './constants.js';

// Funnel metrics. A stage counts as "reached" if the job is there now, was there before
// (status history), or — for interviews — has at least one interview round logged.
const APPLIED_OR_BEYOND = ['applied', 'followup', 'interview', 'offer', 'rejected'];
const RESPONSE = ['interview', 'offer', 'rejected'];

function reached(job) {
  const set = new Set([job.status, ...(job.statusHistory || []).map((h) => h.status)]);
  if ((job.rounds || []).length) set.add('interview');
  return set;
}

const pct = (n, d) => (d ? Math.round((n / d) * 100) : null);

export function computeInsights(jobs) {
  const rows = jobs.map((j) => {
    const r = reached(j);
    return {
      job: j,
      applied: APPLIED_OR_BEYOND.some((s) => r.has(s)),
      responded: RESPONSE.some((s) => r.has(s)),
      interviewed: r.has('interview') || r.has('offer'),
      offer: r.has('offer')
    };
  });
  const applied = rows.filter((r) => r.applied);
  const total = applied.length;
  const responded = applied.filter((r) => r.responded).length;
  const interviewed = applied.filter((r) => r.interviewed).length;
  const offers = applied.filter((r) => r.offer).length;

  const byResume = new Map();
  let noResume = 0;
  for (const r of applied) {
    const name = (r.job.resume || '').trim();
    if (!name) { noResume++; continue; }
    const e = byResume.get(name) || { name, applied: 0, responded: 0, interviewed: 0, offers: 0 };
    e.applied++; if (r.responded) e.responded++; if (r.interviewed) e.interviewed++; if (r.offer) e.offers++;
    byResume.set(name, e);
  }
  const resumes = [...byResume.values()].map((e) => ({
    ...e, responseRate: pct(e.responded, e.applied), interviewRate: pct(e.interviewed, e.applied), offerRate: pct(e.offers, e.applied)
  })).sort((a, b) => b.interviewRate - a.interviewRate || b.offers - a.offers || b.applied - a.applied || a.name.localeCompare(b.name));

  return {
    wishlistOnly: rows.length - total,
    total, responded, interviewed, offers, noResume, resumes,
    responseRate: pct(responded, total), interviewRate: pct(interviewed, total), offerRate: pct(offers, total)
  };
}

export const STALE_DAYS = 14;
const OPEN = ['applied', 'followup', 'interview'];
const avg = (a) => (a.length ? Math.round((a.reduce((s, x) => s + x, 0) / a.length) * 10) / 10 : null);

// Timing metrics. Each uses only the jobs that have the dates it needs (history is recorded from the moment a
// card moves, so older cards without history are left out), and reports how many jobs it is based on.
export function computeTimeMetrics(jobs, today = todayStr()) {
  const response = [], posting = [], toOffer = [], stale = [];
  for (const j of jobs) {
    const h = [...(j.statusHistory || [])].sort((a, b) => a.at - b.at);
    const everApplied = APPLIED_OR_BEYOND.some((s) => reached(j).has(s));
    const firstResponse = h.find((x) => RESPONSE.includes(x.status));
    if (firstResponse && j.dateApplied) {
      const d = daysBetween(j.dateApplied, dateOfTs(firstResponse.at));
      if (d >= 0) response.push(d);
    }
    if (everApplied && j.postedDate && j.dateApplied) {
      const d = daysBetween(j.postedDate, j.dateApplied);
      if (d >= 0) posting.push(d);
    }
    const hi = h.find((x) => x.status === 'interview');
    const ho = h.find((x) => x.status === 'offer');
    if (hi && ho && ho.at >= hi.at) toOffer.push(daysBetween(dateOfTs(hi.at), dateOfTs(ho.at)));
    if (OPEN.includes(j.status)) {
      const last = h.length ? dateOfTs(h[h.length - 1].at) : j.dateApplied;
      if (last) {
        const idle = daysBetween(last, today);
        if (idle >= STALE_DAYS) stale.push({ company: j.company, days: idle });
      }
    }
  }
  stale.sort((a, b) => b.days - a.days || a.company.localeCompare(b.company));
  return {
    response: { avg: avg(response), n: response.length },
    posting: { avg: avg(posting), n: posting.length },
    toOffer: { avg: avg(toOffer), n: toOffer.length },
    stale
  };
}
