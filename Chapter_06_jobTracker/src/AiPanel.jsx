import React, { useEffect, useMemo, useRef, useState } from 'react';
import { runMatch, runQuestions, runMessage, runRecommend, MESSAGE_TYPES, TONES, CATEGORIES } from './ai.js';
import { daysSince, nextRound, roundLabel } from './constants.js';

const field = 'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100';
const btn = 'rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800';
const primary = 'rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700';
const TABS = [['match', 'JD match'], ['pick', 'Best resume'], ['questions', 'Interview Qs'], ['message', 'Recruiter message']];
const scoreColor = (s) => (s >= 75 ? 'text-emerald-600 dark:text-emerald-400' : s >= 50 ? 'text-amber-600 dark:text-amber-400' : 'text-rose-600 dark:text-rose-400');
const barColor = (s) => (s >= 75 ? 'bg-emerald-500' : s >= 50 ? 'bg-amber-500' : 'bg-rose-500');
const GROUND = { exact: ['✓ quoted from resume', 'text-emerald-600 dark:text-emerald-400'], close: ['≈ close to resume text', 'text-amber-600 dark:text-amber-400'], missing: ['⚠ not found in resume — check', 'text-rose-600 dark:text-rose-400'] };

function Copy({ text, label = 'Copy' }) {
  const [done, setDone] = useState(false);
  return <button type="button" className={btn} onClick={async () => { try { await navigator.clipboard.writeText(text); setDone(true); setTimeout(() => setDone(false), 1500); } catch { /* clipboard blocked */ } }}>{done ? 'Copied ✓' : label}</button>;
}

export default function AiPanel({ job, resumes, ai, onSaveJob, onClose, onOpenSetup }) {
  const [tab, setTab] = useState('match');
  const [jd, setJd] = useState(job.jd || '');
  const initial = resumes.find((r) => r.name === job.resume) || resumes[0];
  const [resumeId, setResumeId] = useState(initial?.id || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [results, setResults] = useState({});
  const [msgType, setMsgType] = useState('followup');
  const [tone, setTone] = useState('Professional');
  const [useResume, setUseResume] = useState(true);
  const [extra, setExtra] = useState('');
  const [draft, setDraft] = useState('');
  const [notice, setNotice] = useState('');
  const ctrlRef = useRef(null);

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); ctrlRef.current?.abort('closed'); };
  }, [onClose]);

  const resume = resumes.find((r) => r.id === resumeId) || null;
  // Results describe one specific resume + job description; drop them when those change so nothing stale is shown.
  const clearResults = (kinds) => setResults((s) => { const n = { ...s }; kinds.forEach((k) => delete n[k]); return n; });
  const changeResume = (id) => { setResumeId(id); clearResults(['match', 'questions']); setError(''); setNotice(''); };
  const changeJd = (v) => { setJd(v); clearResults(['match', 'pick', 'questions']); };
  const hasKey = !!ai.apiKey;
  const ready = useMemo(() => ({ key: hasKey, jd: jd.trim().length > 0 }), [hasKey, jd]);

  const saveJd = () => { if ((job.jd || '') !== jd) onSaveJob({ ...job, jd }); };

  async function run(kind) {
    if (busy) return;
    setError(''); setNotice('');
    if (!ready.key) { setError('Add your Groq API key in AI setup first.'); return; }
    if (kind !== 'message' && !ready.jd) { setError('Paste the job description first.'); return; }
    if ((kind === 'match' || kind === 'questions') && !resume) { setError('Add a resume in AI setup, then pick it here.'); return; }
    if (kind === 'pick' && resumes.length === 0) { setError('Add at least one resume in AI setup first.'); return; }
    saveJd();
    clearResults([kind]);
    const ctrl = new AbortController();
    ctrlRef.current = ctrl;
    const timer = setTimeout(() => ctrl.abort('timeout'), 60000);
    setBusy(true);
    try {
      const base = { ai, signal: ctrl.signal, job, jd };
      let out;
      if (kind === 'match') out = await runMatch({ ...base, resume });
      else if (kind === 'questions') out = await runQuestions({ ...base, resume });
      else if (kind === 'pick') out = await runRecommend({ ...base, resumes });
      else {
        const r = nextRound(job) || [...(job.rounds || [])].reverse().find((x) => x.date) || null;
        const round = r ? { name: roundLabel({ ...r, index: (job.rounds || []).indexOf(r) }), date: r.date, interviewer: r.interviewer || null } : null;
        out = await runMessage({ ...base, type: msgType, tone, resume: useResume ? resume : null, extra, daysApplied: daysSince(job.dateApplied), round });
        setDraft(out);
      }
      setResults((s) => ({ ...s, [kind]: out }));
    } catch (e) {
      if (e?.name === 'AbortError') setError(ctrl.signal.reason === 'timeout' ? 'The request took too long (60s). Try again.' : ctrl.signal.reason === 'closed' ? '' : 'Cancelled.');
      else setError(e.message || 'Something went wrong.');
    } finally { clearTimeout(timer); setBusy(false); }
  }

  function appendToNotes(text, heading) {
    const stamp = `${heading}\n${text}`;
    onSaveJob({ ...job, notes: job.notes ? `${job.notes}\n\n${stamp}` : stamp });
    setNotice('Added to this job\'s notes.');
  }

  const questionsText = (q) => CATEGORIES.map((c) => { const items = q.questions.filter((x) => x.category === c); return items.length ? `${c}\n` + items.map((x, i) => `${i + 1}. ${x.question}\n   Why: ${x.why}\n   Talking point: ${x.talkingPoint}`).join('\n') : ''; }).filter(Boolean).join('\n\n');

  const runBar = (kind, label) => (
    <div className="flex flex-wrap items-center gap-2">
      <button type="button" className={primary} onClick={() => run(kind)} disabled={busy}>{busy ? 'Working…' : label}</button>
      {busy && <button type="button" className={btn} onClick={() => ctrlRef.current?.abort('user')}>Cancel</button>}
      <span className="text-xs text-slate-500 dark:text-slate-400">Sends the job description{kind === 'pick' ? ' and all your resumes' : ' and the selected resume'} to Groq.</span>
    </div>
  );

  const resumeSelect = () => (
    <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Resume
      <select className={field + ' mt-1'} value={resumeId} onChange={(e) => changeResume(e.target.value)} aria-label="Resume to use">
        {resumes.length === 0 && <option value="">No resumes added</option>}
        {resumes.map((r) => <option key={r.id} value={r.id}>{r.name}</option>)}
      </select>
    </label>
  );

  const res = results[tab];

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/50" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-label="AI tools" className="flex h-full w-full max-w-2xl flex-col bg-white shadow-2xl dark:bg-slate-900">
        <header className="flex items-start justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <div>
            <h2 className="font-display text-xl font-medium">AI tools</h2>
            <p className="text-sm text-slate-500">{job.title} · {job.company}</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-md px-2 py-1 text-xl leading-none text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">×</button>
        </header>

        <nav className="flex gap-1 border-b border-slate-200 px-4 pt-2 dark:border-slate-800" aria-label="AI tools">
          {TABS.map(([id, label]) => (
            <button key={id} type="button" onClick={() => { setTab(id); setError(''); setNotice(''); }} aria-pressed={tab === id}
              className={`rounded-t-md px-3 py-2 text-sm font-medium ${tab === id ? 'border-b-2 border-blue-600 text-blue-700 dark:text-blue-300' : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'}`}>{label}</button>
          ))}
        </nav>

        <div className="thin-scroll flex-1 space-y-4 overflow-y-auto px-6 py-5">
          {!hasKey && (
            <div role="status" data-testid="no-key" className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
              <span>Add your own Groq API key to use these tools.</span>
              <button type="button" className={btn} onClick={onOpenSetup}>Open AI setup</button>
            </div>
          )}
          {hasKey && resumes.length === 0 && tab !== 'message' && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-blue-50 px-3 py-2 text-sm text-blue-900 dark:bg-blue-950/30 dark:text-blue-200">
              <span>Add at least one resume to use this tool.</span>
              <button type="button" className={btn} onClick={onOpenSetup}>Add resume</button>
            </div>
          )}

          <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Job description
            <textarea className={field + ' mt-1 min-h-32'} value={jd} onChange={(e) => changeJd(e.target.value)} onBlur={saveJd}
              placeholder={tab === 'message' ? 'Optional for messages. Paste the job description for better context.' : 'Paste the job description here (saved on this job).'} aria-label="Job description" />
          </label>

          {tab === 'match' && (<>
            {resumeSelect()}
            {runBar('match', 'Analyse match')}
          </>)}
          {tab === 'pick' && runBar('pick', 'Find best resume')}
          {tab === 'questions' && (<>
            {resumeSelect()}
            {runBar('questions', 'Generate questions')}
          </>)}
          {tab === 'message' && (<>
            <div className="grid grid-cols-2 gap-3">
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Message type
                <select className={field + ' mt-1'} value={msgType} onChange={(e) => setMsgType(e.target.value)} aria-label="Message type">{MESSAGE_TYPES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}</select>
              </label>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Tone
                <select className={field + ' mt-1'} value={tone} onChange={(e) => setTone(e.target.value)} aria-label="Tone">{TONES.map((t) => <option key={t}>{t}</option>)}</select>
              </label>
            </div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300">Anything to mention (optional)
              <input className={field + ' mt-1'} value={extra} onChange={(e) => setExtra(e.target.value)} placeholder="e.g. referred by Priya from the QA team" aria-label="Extra context" />
            </label>
            {resumes.length > 0 && (
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300"><input type="checkbox" checked={useResume} onChange={(e) => setUseResume(e.target.checked)} /> Use resume details</label>
                {useResume && resumeSelect()}
              </div>
            )}
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className={primary} onClick={() => run('message')} disabled={busy}>{busy ? 'Working…' : draft ? 'Regenerate' : 'Write message'}</button>
              {busy && <button type="button" className={btn} onClick={() => ctrlRef.current?.abort('user')}>Cancel</button>}
              <span className="text-xs text-slate-500 dark:text-slate-400">Uses this job's card details; unknown names stay as [placeholders].</span>
            </div>
          </>)}

          {error && <p role="alert" data-testid="ai-error" className="rounded-md bg-rose-50 px-3 py-2 text-sm text-rose-700 dark:bg-rose-950/30 dark:text-rose-300">{error}</p>}
          {notice && <p role="status" className="text-sm text-emerald-600 dark:text-emerald-400">{notice}</p>}
          {busy && <p className="text-sm text-slate-500" data-testid="ai-loading"><span className="mr-2 inline-block h-3 w-3 animate-spin rounded-full border-2 border-slate-300 border-t-blue-600 align-middle" />Asking Groq…</p>}

          {res && tab === 'match' && (
            <section data-testid="match-result" className="space-y-4">
              <div className="flex items-center gap-4">
                <div className={`text-5xl font-bold tabular-nums ${scoreColor(res.score)}`} data-testid="match-score">{res.score}<span className="text-xl">/100</span></div>
                <p className="text-sm text-slate-700 dark:text-slate-300">{res.summary}</p>
              </div>
              {res.truncated && <p className="text-xs text-amber-600">Some of the text was too long and was shortened before analysis.</p>}
              {res.matched.length > 0 && <div><h3 className="mb-1 text-sm font-semibold">Matched requirements</h3>
                <ul className="space-y-2">{res.matched.map((m, i) => (
                  <li key={i} data-testid="matched-item" className="rounded-md border border-slate-200 p-2 text-sm dark:border-slate-700">
                    <p className="font-medium">{m.requirement}</p>
                    {m.evidence && <p className="text-xs text-slate-600 dark:text-slate-400">“{m.evidence}” <span className={GROUND[m.grounded][1]} data-testid="grounding">{GROUND[m.grounded][0]}</span></p>}
                  </li>))}</ul></div>}
              {res.missing.length > 0 && <div><h3 className="mb-1 text-sm font-semibold">Missing from your resume</h3>
                <div className="flex flex-wrap gap-1.5">{res.missing.map((m, i) => <span key={i} className="rounded-full bg-rose-50 px-2.5 py-0.5 text-xs text-rose-700 dark:bg-rose-950/40 dark:text-rose-300">{m}</span>)}</div></div>}
              {res.suggestions.length > 0 && <div><h3 className="mb-1 text-sm font-semibold">Suggestions</h3>
                <ul className="list-disc space-y-1 pl-5 text-sm">{res.suggestions.map((s, i) => <li key={i}>{s}</li>)}</ul></div>}
              <p className="text-xs text-slate-500">AI estimate based only on the text you provided. Review it before acting on it.</p>
            </section>
          )}

          {res && tab === 'pick' && (
            <section data-testid="pick-result" className="space-y-3">
              {res.truncated && <p className="text-xs text-amber-600">Some of the text was too long and was shortened before analysis.</p>}
              {res.ranking.map((r, i) => (
                <div key={r.id} data-testid="pick-row" className="rounded-md border border-slate-200 p-3 dark:border-slate-700">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-semibold">{i + 1}. {r.name} {i === 0 && <span className="ml-1 rounded-full bg-emerald-100 px-2 py-0.5 text-xs text-emerald-700 dark:bg-emerald-900 dark:text-emerald-200">Best fit</span>}</p>
                    <span className={`text-lg font-bold tabular-nums ${scoreColor(r.score)}`}>{r.score}</span>
                  </div>
                  <div className="my-2 h-2 rounded bg-slate-100 dark:bg-slate-800"><div className={`h-2 rounded ${barColor(r.score)}`} style={{ width: `${r.score}%` }} /></div>
                  <p className="text-sm text-slate-700 dark:text-slate-300">{r.reason}</p>
                  <div className="mt-2">
                    {job.resume === r.name ? <span className="text-xs text-emerald-600">✓ Already set as this job's resume</span>
                      : <button type="button" className={btn} onClick={() => { onSaveJob({ ...job, resume: r.name }); setNotice(`Resume set to "${r.name}".`); }}>Use this resume</button>}
                  </div>
                </div>))}
              {res.unscored.length > 0 && <p className="text-xs text-slate-500">Not scored by the model: {res.unscored.join(', ')}.</p>}
            </section>
          )}

          {res && tab === 'questions' && (
            <section data-testid="questions-result" className="space-y-4">
              {res.truncated && <p className="text-xs text-amber-600">Some of the text was too long and was shortened before analysis.</p>}
              <div className="flex gap-2"><Copy text={questionsText(res)} label="Copy all" />
                <button type="button" className={btn} onClick={() => appendToNotes(questionsText(res), 'AI interview questions:')}>Add to job notes</button></div>
              {CATEGORIES.map((c) => { const items = res.questions.filter((q) => q.category === c); return items.length ? (
                <div key={c}><h3 className="mb-1 text-sm font-semibold">{c}</h3>
                  <ol className="space-y-2">{items.map((q, i) => (
                    <li key={i} data-testid="question" className="rounded-md border border-slate-200 p-2 text-sm dark:border-slate-700">
                      <p className="font-medium">{q.question}</p>
                      {q.why && <p className="text-xs text-slate-600 dark:text-slate-400"><strong>Why:</strong> {q.why}</p>}
                      {q.talkingPoint && <p className="text-xs text-slate-600 dark:text-slate-400"><strong>Talking point:</strong> {q.talkingPoint}</p>}
                    </li>))}</ol></div>) : null; })}
              <p className="text-xs text-slate-500">Notes are added to the job's Notes field, not to interview rounds.</p>
            </section>
          )}

          {tab === 'message' && draft && (
            <section data-testid="message-result" className="space-y-2">
              <textarea className={field + ' min-h-56 font-sans'} value={draft} onChange={(e) => setDraft(e.target.value)} aria-label="Generated message" />
              <div className="flex flex-wrap gap-2">
                <Copy text={draft} />
                {job.contactEmail && (() => { const m = draft.match(/^Subject:\s*(.*)\n+([\s\S]*)$/i); return <a className={btn} href={`mailto:${job.contactEmail}?subject=${encodeURIComponent(m ? m[1] : '')}&body=${encodeURIComponent(m ? m[2] : draft)}`}>Open in email app</a>; })()}
              </div>
              <p className="text-xs text-slate-500">Edit freely. Replace any [placeholders] before sending.</p>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
