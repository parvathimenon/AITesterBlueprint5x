import React from 'react';
import Icon from './Icons.jsx';
import { COLUMNS } from './constants.js';
import { computeInsights, computeTimeMetrics } from './insights.js';
import { upcomingRounds } from './attention.js';
import { roundLabel } from './constants.js';

const card = 'rounded-3xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700/60 dark:bg-slate-900/80 dark:shadow-none';
const badge = 'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#f7a08b] to-[#dc5a42] text-white shadow-sm';
const stmt = 'font-display text-2xl font-medium leading-tight text-slate-900 md:text-[1.7rem] dark:text-slate-50';
const pill = 'mt-4 flex w-full items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-left text-sm text-slate-700 transition-colors hover:border-[#f08a74]/60 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800/60 dark:text-slate-200 dark:hover:bg-slate-800';

function Head({ icon, title }) {
  return <div className="mb-3 flex items-center gap-3"><span className={badge}><Icon name={icon} size={18} /></span><h2 className="text-sm font-medium text-slate-700 dark:text-slate-200">{title}</h2></div>;
}
const Go = ({ onClick, children, testid }) => (
  <button type="button" onClick={onClick} data-testid={testid} className={pill}><span>{children}</span><Icon name="arrow" size={16} className="text-slate-400" /></button>
);

function Ring({ value }) {
  const r = 62, c = 2 * Math.PI * r;
  const pct = value == null ? 0 : value;
  return (
    <svg viewBox="0 0 160 160" className="h-44 w-44" role="img" aria-label={value == null ? 'No data' : `${value} percent`}>
      <defs><linearGradient id="ringg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#f7a08b" /><stop offset="100%" stopColor="#e0553d" /></linearGradient></defs>
      <circle cx="80" cy="80" r={r} fill="none" strokeWidth="13" className="stroke-slate-200 dark:stroke-slate-700/70" />
      <circle cx="80" cy="80" r={r} fill="none" strokeWidth="13" strokeLinecap="round" stroke="url(#ringg)" className="ring-progress"
        strokeDasharray={c} strokeDashoffset={c * (1 - pct / 100)} transform="rotate(-90 80 80)" />
    </svg>
  );
}

const STAGE_ICON = { wishlist: 'bookmark', applied: 'send', followup: 'chat', interview: 'users', offer: 'check' };

export default function Dashboard({ jobs, resumes, ai, attention, onNavigate, onOpenJob, onAdd, onSnooze, onOpenSetup, onLoadDemo }) {
  const s = computeInsights(jobs);
  const t = computeTimeMetrics(jobs);
  const up = upcomingRounds(jobs);
  const thisWeek = up.filter((u) => u.days <= 7);
  const counts = Object.fromEntries(COLUMNS.map((c) => [c.id, jobs.filter((j) => j.status === c.id).length]));
  const flow = ['wishlist', 'applied', 'followup', 'interview', 'offer'];
  const highlight = ['interview', 'followup', 'applied', 'wishlist'].find((id) => counts[id] > 0);
  const top = attention[0];
  const best = s.resumes[0];
  const pctText = (v) => (v == null ? '—' : `${v}%`);
  const funnel = [
    { k: 'Applied', n: s.total, dot: 'bg-slate-400' },
    { k: 'Got a response', n: s.responded, dot: 'bg-amber-400' },
    { k: 'Interviewed', n: s.interviewed, dot: 'bg-violet-400' },
    { k: 'Offers', n: s.offers, dot: 'bg-emerald-400' }
  ];

  return (
    <div className="mx-auto max-w-[1280px] space-y-4 pb-4" data-testid="dashboard">
      <div className="px-1 pt-1 text-center">
        <h2 className="font-display text-3xl font-medium text-slate-900 md:text-4xl dark:text-slate-50">Job Search Command Center</h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400" data-testid="dash-sub">
          {jobs.length === 0 ? 'Add your first job to start tracking.' : `${jobs.length} job${jobs.length === 1 ? '' : 's'} tracked · ${s.total} applied · ${attention.length} need${attention.length === 1 ? 's' : ''} attention`}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12">
        {/* Today's focus (cream highlight card) */}
        <section data-testid="card-focus" className="flex flex-col rounded-3xl border border-[#e6dccf] bg-[#f1eae0] p-5 text-[#1c1917] shadow-md xl:col-span-4">
          <div className="mb-3 flex items-center gap-3"><span className={badge}><Icon name="target" size={18} /></span><h2 className="text-sm font-medium">Today's focus</h2></div>
          {top ? (<>
            <p className="font-display text-[2rem] font-medium leading-tight" data-testid="focus-title">
              {top.kind === 'interview' ? 'Prepare for' : 'Follow up with'} {top.job.company}
            </p>
            <p className="mt-2 text-sm text-[#5a5047]">{top.job.title} · {top.label}</p>
            <div className="mt-auto flex flex-wrap items-center gap-2 pt-6">
              <button type="button" onClick={() => onOpenJob(top.job)} className="inline-flex items-center gap-2 rounded-xl border border-[#d9cdbd] bg-white/70 px-3.5 py-2 text-sm font-medium hover:bg-white" data-testid="focus-open">Open job <Icon name="arrow" size={15} /></button>
              <span className="rounded-full bg-[#e4d8c8] px-3 py-1 text-xs font-medium text-[#5a5047]" data-testid="focus-count">{attention.length} need{attention.length === 1 ? 's' : ''} attention</span>
            </div>
          </>) : (<>
            <p className="font-display text-[2rem] font-medium leading-tight" data-testid="focus-title">{jobs.length === 0 ? 'Add your first job' : "You're all caught up"}</p>
            <p className="mt-2 text-sm text-[#5a5047]">{jobs.length === 0 ? 'Save a role you like, then move it across the board as it progresses.' : 'No follow-ups or interviews need action right now.'}</p>
            <div className="mt-auto flex flex-wrap items-center gap-2 pt-6">
              <button type="button" onClick={onAdd} className="inline-flex items-center gap-2 rounded-xl border border-[#d9cdbd] bg-white/70 px-3.5 py-2 text-sm font-medium hover:bg-white" data-testid="focus-add">Add a job <Icon name="arrow" size={15} /></button>
              {jobs.length === 0 && <button type="button" onClick={onLoadDemo} className="rounded-xl px-3 py-2 text-sm font-medium text-[#8a3a28] underline" data-testid="dash-load-demo">Load demo data</button>}
            </div>
          </>)}
        </section>

        {/* Interview-rate ring */}
        <section data-testid="card-ring" className={card + ' flex flex-col items-center xl:col-span-3'}>
          <div className="self-start"><Head icon="chart" title="Interview rate" /></div>
          <div className="relative flex items-center justify-center">
            <Ring value={s.total ? s.interviewRate : null} />
            <div className="absolute text-center">
              <p className="font-display text-5xl font-medium leading-none text-slate-900 dark:text-white" data-testid="ring-value">{s.total ? s.interviewRate : '—'}{s.total ? <span className="text-2xl">%</span> : null}</p>
              <p className="mt-1 text-xs text-[#e0715a]" data-testid="ring-sub">{s.total ? `${s.interviewed} of ${s.total} applied` : 'No applications yet'}</p>
            </div>
          </div>
          <p className="mt-3 w-full rounded-xl bg-slate-100 px-3 py-2 text-center text-sm text-slate-600 dark:bg-slate-800/70 dark:text-slate-300" data-testid="ring-foot">Response rate {pctText(s.responseRate)} · Offers {s.offers}</p>
        </section>

        {/* Funnel (progress bars) */}
        <section data-testid="card-funnel" className={card + ' md:col-span-2 xl:col-span-5'}>
          <Head icon="chart" title="Application funnel" />
          <div className="space-y-4 pt-1">
            {funnel.map((f) => {
              const p = s.total ? Math.round((f.n / s.total) * 100) : 0;
              return (
                <div key={f.k} data-testid="funnel-row" className="flex items-center gap-3 text-sm">
                  <span className="w-32 shrink-0 text-slate-700 dark:text-slate-200">{f.k}</span>
                  <div className="h-2.5 flex-1 rounded-full bg-slate-200 dark:bg-slate-700/60"><div className="h-2.5 rounded-full bg-gradient-to-r from-[#f7a08b] to-[#e0553d]" style={{ width: `${p}%`, minWidth: f.n ? 6 : 0 }} /></div>
                  <span className="w-20 shrink-0 whitespace-nowrap text-right tabular-nums text-slate-700 dark:text-slate-200">{f.n} · {p}%</span>
                  <span className={`h-2.5 w-2.5 shrink-0 rounded-full ${f.dot}`} />
                </div>
              );
            })}
          </div>
          <p className="mt-5 text-xs text-slate-500 dark:text-slate-400">{s.wishlistOnly ? `${s.wishlistOnly} more still in Wishlist (not counted).` : 'Counts jobs that have moved past Wishlist.'}</p>
        </section>

        {/* Pipeline timeline */}
        <section data-testid="card-pipeline" className={card + ' md:col-span-2 xl:col-span-6'}>
          <Head icon="calendar" title="Pipeline" />
          <ol className="flex items-start justify-between gap-1 px-1 pb-1 pt-3">
            {flow.map((id, i) => {
              const col = COLUMNS.find((c) => c.id === id);
              const active = id === highlight;
              return (
                <React.Fragment key={id}>
                  <li className="flex w-16 shrink-0 flex-col items-center text-center sm:w-20">
                    <button type="button" onClick={() => onNavigate('board')} aria-label={`${col.title}: ${counts[id]}`} data-testid={`pipe-${id}`}
                      className={`relative flex h-14 w-14 items-center justify-center rounded-full border text-slate-600 transition-colors hover:border-[#f08a74] dark:text-slate-300 ${active ? 'border-[#f08a74] bg-[#f08a74]/10 text-[#e0715a] shadow-[0_0_0_4px_rgba(240,138,116,.12)] dark:text-[#f08a74]' : 'border-slate-300 bg-slate-100 dark:border-slate-700 dark:bg-slate-800/70'}`}>
                      <Icon name={STAGE_ICON[id]} size={22} />
                      <span className="absolute -right-1 -top-1 min-w-5 rounded-full bg-slate-900 px-1.5 text-[11px] font-semibold leading-5 text-white dark:bg-slate-100 dark:text-slate-900" data-testid={`pipe-count-${id}`}>{counts[id]}</span>
                    </button>
                    <span className={`mt-2 text-xs ${active ? 'font-semibold text-[#e0715a] dark:text-[#f08a74]' : 'text-slate-600 dark:text-slate-300'}`}>{col.title}</span>
                  </li>
                  {i < flow.length - 1 && <li aria-hidden className="mt-6 flex-1 border-t border-dashed border-[#f08a74]/60" />}
                </React.Fragment>
              );
            })}
          </ol>
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400" data-testid="pipe-foot">Rejected: {counts.rejected} · Highlighted stage is the furthest one that still has open jobs.</p>
        </section>

        {/* Interviews */}
        <section data-testid="card-interviews" className={card + ' flex flex-col xl:col-span-3'}>
          <Head icon="users" title="Interviews" />
          <p className={stmt} data-testid="interviews-title">{thisWeek.length ? `${thisWeek.length} in the next 7 days` : up.length ? `${up.length} scheduled` : 'Nothing scheduled'}</p>
          <ul className="mt-2 space-y-1 text-sm text-slate-600 dark:text-slate-300">
            {up.slice(0, 3).map((u, i) => (
              <li key={i} data-testid="interview-item" className="truncate"><strong className="font-medium text-slate-800 dark:text-slate-100">{u.job.company}</strong> · {roundLabel(u.round)} · {u.days === 0 ? 'today' : `in ${u.days}d`}</li>
            ))}
            {up.length === 0 && <li className="text-slate-500">Add interview rounds to a job to see them here.</li>}
          </ul>
          <div className="mt-auto"><Go onClick={() => onNavigate('board')}>Open board</Go></div>
        </section>

        {/* AI */}
        <section data-testid="card-ai" className={card + ' flex flex-col xl:col-span-3'}>
          <Head icon="sparkle" title="AI assistant" />
          <p className={stmt} data-testid="ai-title">{ai.apiKey ? 'AI tools are ready' : 'Add your Groq key'}</p>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">JD match, best resume, interview questions and recruiter messages. {resumes.length} resume{resumes.length === 1 ? '' : 's'} saved.</p>
          <div className="mt-auto"><Go onClick={onOpenSetup} testid="ai-open">{ai.apiKey ? 'Manage key & resumes' : 'Set up AI'}</Go></div>
        </section>

        {/* Resume performance */}
        <section data-testid="card-resume" className={card + ' flex flex-col xl:col-span-4'}>
          <Head icon="doc" title="Resume performance" />
          <p className={stmt} data-testid="resume-title">{best ? best.name : 'No resume data yet'}</p>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300" data-testid="resume-sub">
            {best ? `${pctText(best.interviewRate)} interview rate · ${best.applied} applied${best.applied < 3 ? ' (small sample)' : ''}` : 'Add a resume name to your jobs to compare which one performs best.'}
          </p>
          <div className="mt-auto"><Go onClick={() => onNavigate('insights')}>View insights</Go></div>
        </section>

        {/* Timing */}
        <section data-testid="card-timing" className={card + ' flex flex-col xl:col-span-4'}>
          <Head icon="clock" title="Timing" />
          <p className={stmt} data-testid="timing-title">{t.response.avg == null ? 'Not enough history yet' : `${t.response.avg} days to first response`}</p>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300" data-testid="timing-sub">
            {t.response.n ? `Average over ${t.response.n} job${t.response.n === 1 ? '' : 's'}. ` : 'Move cards between columns to build history. '}{t.stale.length ? `${t.stale.length} stale application${t.stale.length === 1 ? '' : 's'} (14+ days idle).` : 'No stale applications.'}
          </p>
          <div className="mt-auto"><Go onClick={() => onNavigate('insights')}>Open timing details</Go></div>
        </section>

        {/* Needs attention */}
        <section data-testid="card-attention" className={card + ' flex flex-col md:col-span-2 xl:col-span-4'}>
          <Head icon="bell" title="Needs attention" />
          {attention.length === 0 ? <p className={stmt} data-testid="attention-empty">Nothing needs action</p> : (
            <ul className="space-y-2" data-testid="dash-attention">
              {attention.slice(0, 4).map((it, i) => (
                <li key={it.job.id + it.kind + i} data-testid="dash-attention-item" className="flex items-center justify-between gap-2 rounded-xl bg-slate-100 px-3 py-2 text-sm dark:bg-slate-800/70">
                  <button type="button" onClick={() => onOpenJob(it.job)} className="min-w-0 truncate text-left hover:underline"><strong className="font-medium">{it.job.company}</strong> · {it.label}</button>
                  {it.kind !== 'interview' && <button type="button" onClick={() => onSnooze(it.job, 3)} className="shrink-0 rounded-full bg-white px-2 py-0.5 text-xs text-slate-600 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-200">Snooze 3d</button>}
                </li>
              ))}
              {attention.length > 4 && <li className="px-1 text-xs text-slate-500">+{attention.length - 4} more on the board</li>}
            </ul>
          )}
        </section>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 px-4 py-3 text-xs text-slate-500 dark:border-slate-700/60 dark:text-slate-400">
        <span className="flex items-center gap-2"><Icon name="shield" size={16} /> Private. Everything is stored in your browser.</span>
        <span className="flex flex-wrap gap-2">
          {['Reminders', 'Insights', 'AI tools with your own key'].map((x) => <span key={x} className="rounded-full border border-slate-200 px-3 py-1 dark:border-slate-700">{x}</span>)}
        </span>
      </div>
    </div>
  );
}
