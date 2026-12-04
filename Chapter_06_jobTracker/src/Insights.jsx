import React from 'react';
import { computeInsights, computeTimeMetrics, STALE_DAYS } from './insights.js';

const Tile = ({ label, value, sub, testid }) => (
  <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700/60 dark:bg-slate-900/80" data-testid={testid}>
    <p className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</p>
    <p className="font-display mt-1 text-4xl font-medium text-slate-900 dark:text-slate-100">{value}</p>
    <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">{sub}</p>
  </div>
);

const show = (v) => (v == null ? '—' : `${v}%`);

export default function Insights({ jobs }) {
  const s = computeInsights(jobs);
  if (s.total === 0) {
    return (
      <div className="mx-auto max-w-xl p-10 text-center text-sm text-slate-500" data-testid="insights-empty">
        <p className="text-base font-medium text-slate-700 dark:text-slate-200">No applications to analyse yet</p>
        <p className="mt-1">Insights count jobs that have moved past Wishlist. Add or move a job to Applied to see your funnel.</p>
      </div>
    );
  }
  const stages = [
    { key: 'Applied', n: s.total, color: 'bg-blue-500' },
    { key: 'Got a response', n: s.responded, color: 'bg-amber-500' },
    { key: 'Interviewed', n: s.interviewed, color: 'bg-violet-500' },
    { key: 'Offer', n: s.offers, color: 'bg-emerald-500' }
  ];
  const best = s.resumes[0];
  const t = computeTimeMetrics(jobs);
  const days = (m) => (m.avg == null ? '—' : `${m.avg}`);
  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4" data-testid="insights">
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Tile testid="tile-applications" label="Applications" value={s.total} sub={s.wishlistOnly ? `${s.wishlistOnly} still in Wishlist` : 'Past Wishlist'} />
        <Tile testid="tile-response" label="Response rate" value={show(s.responseRate)} sub={`${s.responded} of ${s.total}`} />
        <Tile testid="tile-interview" label="Interview rate" value={show(s.interviewRate)} sub={`${s.interviewed} of ${s.total}`} />
        <Tile testid="tile-offer" label="Offers" value={s.offers} sub={`Offer rate ${show(s.offerRate)}`} />
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700/60 dark:bg-slate-900/80">
        <h2 className="mb-3 text-sm font-semibold">Funnel</h2>
        <div className="space-y-2">
          {stages.map((st) => (
            <div key={st.key} className="flex items-center gap-3 text-sm">
              <span className="w-32 shrink-0 text-slate-600 dark:text-slate-300">{st.key}</span>
              <div className="h-5 flex-1 rounded bg-slate-100 dark:bg-slate-800">
                <div className={`h-5 rounded ${st.color}`} style={{ width: `${(st.n / s.total) * 100}%`, minWidth: st.n ? 4 : 0 }} />
              </div>
              <span className="w-20 shrink-0 text-right tabular-nums text-slate-700 dark:text-slate-200">{st.n} · {Math.round((st.n / s.total) * 100)}%</span>
            </div>
          ))}
        </div>
      </section>

      <section data-testid="timing" className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700/60 dark:bg-slate-900/80">
        <h2 className="mb-3 text-sm font-semibold">Timing</h2>
        <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
          <Tile testid="time-response" label="Days to first response" value={days(t.response)} sub={t.response.n ? `Average over ${t.response.n} job${t.response.n > 1 ? 's' : ''}` : 'Not enough history yet'} />
          <Tile testid="time-posting" label="Posting → applying" value={days(t.posting)} sub={t.posting.n ? `Average days, ${t.posting.n} job${t.posting.n > 1 ? 's' : ''}` : 'Add posting dates to jobs'} />
          <Tile testid="time-offer" label="Interview → offer" value={days(t.toOffer)} sub={t.toOffer.n ? `Average days, ${t.toOffer.n} job${t.toOffer.n > 1 ? 's' : ''}` : 'No offers with history yet'} />
          <Tile testid="time-stale" label={`Stale (${STALE_DAYS}+ days idle)`} value={t.stale.length} sub={t.stale.length ? t.stale.slice(0, 3).map((x) => `${x.company} (${x.days}d)`).join(', ') + (t.stale.length > 3 ? '…' : '') : 'No open application is stuck'} />
        </div>
        <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">Based only on jobs that have the needed dates. Stage history is recorded from the moment a card is created or moved, so older cards are left out until they move.</p>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-700/60 dark:bg-slate-900/80">
        <h2 className="mb-1 text-sm font-semibold">Resume performance</h2>
        {s.resumes.length === 0 ? (
          <p className="text-sm text-slate-500">Add a resume name to your applications to compare which one performs best.</p>
        ) : (
          <>
            <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">Ranked by interview rate, then offers, then number of applications.</p>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm" data-testid="resume-table">
                <thead className="text-xs text-slate-500 dark:text-slate-400">
                  <tr><th className="py-1 pr-3">Resume</th><th className="px-2">Applied</th><th className="px-2">Responses</th><th className="px-2">Interviews</th><th className="px-2">Offers</th><th className="px-2">Interview rate</th></tr>
                </thead>
                <tbody>
                  {s.resumes.map((r, i) => (
                    <tr key={r.name} className="border-t border-slate-100 dark:border-slate-800">
                      <td className="py-2 pr-3 font-medium">
                        {r.name}
                        {i === 0 && <span data-testid="best-resume" className="ml-2 rounded-full bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:bg-emerald-900 dark:text-emerald-200">Best so far</span>}
                        {r.applied < 3 && <span className="ml-2 text-xs text-slate-400">small sample</span>}
                      </td>
                      <td className="px-2 tabular-nums">{r.applied}</td>
                      <td className="px-2 tabular-nums">{r.responded}</td>
                      <td className="px-2 tabular-nums">{r.interviewed}</td>
                      <td className="px-2 tabular-nums">{r.offers}</td>
                      <td className="px-2 tabular-nums">{show(r.interviewRate)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {best && best.applied < 3 && <p className="mt-2 text-xs text-amber-600 dark:text-amber-400">Resumes with fewer than 3 applications are too small a sample to draw a firm conclusion.</p>}
            {s.noResume > 0 && <p className="mt-1 text-xs text-slate-500">{s.noResume} application(s) have no resume name and are not included here.</p>}
          </>
        )}
      </section>

      <p className="text-xs text-slate-500 dark:text-slate-400">
        How these are counted: <strong>Applied</strong> = any job that has moved past Wishlist. <strong>Response</strong> = reached Interview, Offer or Rejected.
        <strong> Interviewed</strong> = reached Interview or Offer, or has an interview round logged. A job counts at a stage if it was ever there (status history is recorded from now on; older cards use their current column).
      </p>
    </div>
  );
}
