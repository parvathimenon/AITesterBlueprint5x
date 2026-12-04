import React, { useEffect, useState } from 'react';
import { COLUMNS, todayStr, WORK_MODES, JOB_TYPES, EMAIL_RE, cleanTags, dateOfTs, daysBetween } from './constants.js';

const empty = () => ({
  company: '', title: '', url: '', resume: '', dateApplied: todayStr(), salary: '', notes: '', status: 'wishlist',
  followUpDate: '', postedDate: '', rounds: [],
  location: '', workMode: '', jobType: '', contactName: '', contactEmail: '', priority: false, tags: [], jd: ''
});

const field = 'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100';
const lbl = 'block text-sm font-medium text-slate-700 dark:text-slate-300';
const hint = 'mt-1 block text-xs font-normal text-slate-500 dark:text-slate-400';
const err = 'mt-1 block text-xs text-rose-600 dark:text-rose-400';

// Must live at module level: defining it inside JobModal would remount every field on each keystroke.
function Section({ title, children }) {
  return (
    <section className="space-y-4 border-t border-slate-200 pt-5 first:border-0 first:pt-0 dark:border-slate-800">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">{title}</h3>
      {children}
    </section>
  );
}

const fmtDate = (ts) => new Date(ts).toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

function Timeline({ history }) {
  const h = [...history].sort((a, b) => a.at - b.at);
  const today = todayStr();
  return (
    <ol data-testid="timeline" className="relative ml-2 space-y-3 border-l border-slate-200 pl-4 dark:border-slate-700">
      {h.map((e, i) => {
        const col = COLUMNS.find((c) => c.id === e.status);
        const next = h[i + 1];
        const days = daysBetween(dateOfTs(e.at), next ? dateOfTs(next.at) : today);
        return (
          <li key={i} data-testid="timeline-item" className="relative text-sm">
            <span className={`absolute -left-[21px] top-1.5 h-2.5 w-2.5 rounded-full ${col?.dot || 'bg-slate-400'}`} />
            <p className="font-medium text-slate-800 dark:text-slate-100">{col?.title || e.status} <span className="font-normal text-slate-500">· {e.approx ? `since ${fmtDate(e.at)} (approx.)` : fmtDate(e.at)}</span></p>
            <p className="text-xs text-slate-500 dark:text-slate-400">{next ? `${days} day${days === 1 ? '' : 's'} in this stage` : days === 0 ? 'Current stage · since today' : `Current stage · ${days} day${days === 1 ? '' : 's'}`}</p>
          </li>
        );
      })}
    </ol>
  );
}

function TagInput({ tags, onChange, suggestions }) {
  const [text, setText] = useState('');
  const add = (raw) => {
    const parts = raw.split(',');
    onChange(cleanTags([...tags, ...parts]));
    setText('');
  };
  return (
    <div className="mt-1 rounded-md border border-slate-300 bg-white p-2 dark:border-slate-600 dark:bg-slate-800">
      <div className="flex flex-wrap gap-1.5">
        {tags.map((t) => (
          <span key={t} data-testid="tag-chip" className="flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5 text-xs text-slate-700 dark:bg-slate-700 dark:text-slate-100">
            {t}
            <button type="button" aria-label={`Remove tag ${t}`} onClick={() => onChange(tags.filter((x) => x !== t))} className="text-slate-500 hover:text-rose-600">×</button>
          </span>
        ))}
        <input aria-label="Add tag" list="tag-options" value={text} placeholder={tags.length ? '' : 'Type a tag, press Enter'}
          onChange={(e) => (e.target.value.endsWith(',') ? add(e.target.value) : setText(e.target.value))}
          onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); if (text.trim()) add(text); } else if (e.key === 'Backspace' && !text && tags.length) onChange(tags.slice(0, -1)); }}
          onBlur={() => text.trim() && add(text)}
          className="min-w-24 flex-1 bg-transparent text-sm text-slate-900 outline-none dark:text-slate-100" />
        <datalist id="tag-options">{suggestions.filter((t) => !tags.includes(t)).map((t) => <option key={t} value={t} />)}</datalist>
      </div>
    </div>
  );
}

export default function JobModal({ job, defaultStatus, resumes, allTags = [], onSave, onClose }) {
  const [form, setForm] = useState(() => (job ? { followUpDate: '', postedDate: '', rounds: [], location: '', workMode: '', jobType: '', contactName: '', contactEmail: '', priority: false, tags: [], jd: '', ...job } : { ...empty(), status: defaultStatus || 'wishlist' }));
  const [errors, setErrors] = useState({});

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  const setRound = (id, k, v) => setForm((f) => ({ ...f, rounds: f.rounds.map((r) => (r.id === id ? { ...r, [k]: v } : r)) }));
  const addRound = () => setForm((f) => ({ ...f, rounds: [...f.rounds, { id: crypto.randomUUID(), name: '', date: '', interviewer: '', prep: '' }] }));
  const removeRound = (id) => setForm((f) => ({ ...f, rounds: f.rounds.filter((r) => r.id !== id) }));

  function validate() {
    const er = {};
    if (!form.company.trim()) er.company = 'Company name is required.';
    if (!form.title.trim()) er.title = 'Job title is required.';
    if (form.url.trim()) {
      try {
        const u = new URL(form.url.trim());
        if (!/^https?:$/.test(u.protocol)) throw new Error();
      } catch { er.url = 'Enter a valid http(s) URL.'; }
    }
    if (!form.dateApplied) er.dateApplied = 'Date is required.';
    if (form.contactEmail.trim() && !EMAIL_RE.test(form.contactEmail.trim())) er.contactEmail = 'Enter a valid email address.';
    return er;
  }

  function submit(e) {
    e.preventDefault();
    const er = validate();
    setErrors(er);
    if (Object.keys(er).length) return;
    onSave({
      ...form,
      company: form.company.trim(), title: form.title.trim(), url: form.url.trim(),
      resume: form.resume.trim(), salary: form.salary.trim(), followUpDate: form.followUpDate || '', postedDate: form.postedDate || '',
      location: form.location.trim(), contactName: form.contactName.trim(), contactEmail: form.contactEmail.trim(), tags: cleanTags(form.tags)
    });
  }

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/50 backdrop-blur-[1px]" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <form onSubmit={submit} noValidate role="dialog" aria-label={job ? 'Edit job' : 'Add job'}
        className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl dark:bg-slate-900">
        <header className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <h2 className="font-display text-xl font-medium text-slate-900 dark:text-slate-100">{job ? 'Edit job' : 'Add job'}</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-md px-2 py-1 text-xl leading-none text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">×</button>
        </header>

        <div className="thin-scroll flex-1 space-y-5 overflow-y-auto px-6 py-5">
          <Section title="Basics">
            <label className={lbl}>Company *
              <input className={field + ' mt-1'} value={form.company} onChange={set('company')} autoFocus />
              {errors.company && <span className={err}>{errors.company}</span>}
            </label>
            <label className={lbl}>Job title / role *
              <input className={field + ' mt-1'} value={form.title} onChange={set('title')} />
              {errors.title && <span className={err}>{errors.title}</span>}
            </label>
            <label className={lbl}>LinkedIn job URL
              <input className={field + ' mt-1'} value={form.url} onChange={set('url')} placeholder="https://www.linkedin.com/jobs/view/…" />
              {errors.url && <span className={err}>{errors.url}</span>}
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className={lbl}>Status
                <select className={field + ' mt-1'} value={form.status} onChange={set('status')}>
                  {COLUMNS.map((c) => <option key={c.id} value={c.id}>{c.title}</option>)}
                </select>
              </label>
              <label className={lbl}>Resume used
                <input className={field + ' mt-1'} value={form.resume} onChange={set('resume')} list="resume-options" placeholder="e.g. SDE_Resume_v3" />
                <datalist id="resume-options">{resumes.map((r) => <option key={r} value={r} />)}</datalist>
              </label>
            </div>
          </Section>

          <Section title="Role details">
            <div className="grid grid-cols-2 gap-3">
              <label className={lbl}>Location
                <input className={field + ' mt-1'} value={form.location} onChange={set('location')} placeholder="e.g. Bengaluru" />
              </label>
              <label className={lbl}>Work mode
                <select className={field + ' mt-1'} value={form.workMode} onChange={set('workMode')}>
                  <option value="">Not specified</option>
                  {WORK_MODES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                </select>
              </label>
              <label className={lbl}>Job type
                <select className={field + ' mt-1'} value={form.jobType} onChange={set('jobType')}>
                  <option value="">Not specified</option>
                  {JOB_TYPES.map((m) => <option key={m.id} value={m.id}>{m.label}</option>)}
                </select>
              </label>
              <label className={lbl}>Salary range
                <input className={field + ' mt-1'} value={form.salary} onChange={set('salary')} placeholder="₹25-30 LPA or $150-180K" />
              </label>
            </div>
            <label className="flex items-center gap-2 text-sm font-medium text-slate-700 dark:text-slate-300">
              <input type="checkbox" checked={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.checked }))} className="h-4 w-4" />
              Priority (star)
            </label>
          </Section>

          <Section title="Dates & reminders">
            <div className="grid grid-cols-3 gap-3">
              <label className={lbl}>Job posting date
                <input type="date" className={field + ' mt-1'} value={form.postedDate || ''} onChange={set('postedDate')} />
              </label>
              <label className={lbl}>Date applied
                <input type="date" className={field + ' mt-1'} value={form.dateApplied} onChange={set('dateApplied')} />
                {errors.dateApplied && <span className={err}>{errors.dateApplied}</span>}
              </label>
              <label className={lbl}>Follow-up date
                <input type="date" className={field + ' mt-1'} value={form.followUpDate || ''} onChange={set('followUpDate')} />
              </label>
            </div>
            <p className={hint + ' !mt-0'}>Posting date is optional. A reminder shows on the card when the follow-up date is due or overdue.</p>
          </Section>

          <Section title="Contact">
            <div className="grid grid-cols-2 gap-3">
              <label className={lbl}>Contact person
                <input className={field + ' mt-1'} value={form.contactName} onChange={set('contactName')} placeholder="Recruiter / referral" />
              </label>
              <label className={lbl}>Contact email
                <input type="email" className={field + ' mt-1'} value={form.contactEmail} onChange={set('contactEmail')} placeholder="name@company.com" />
                {errors.contactEmail && <span className={err}>{errors.contactEmail}</span>}
              </label>
            </div>
          </Section>

          <Section title="Notes & tags">
            <label className={lbl}>Notes
              <textarea className={field + ' mt-1 min-h-24'} value={form.notes} onChange={set('notes')} placeholder="Recruiter name, referral info…" />
            </label>
            <label className={lbl}>Job description
              <textarea className={field + ' mt-1 min-h-24'} value={form.jd || ''} onChange={set('jd')} placeholder="Paste the job description (used by the AI tools)" />
            </label>
            <div className={lbl}>Tags
              <TagInput tags={form.tags} onChange={(t) => setForm((f) => ({ ...f, tags: t }))} suggestions={allTags} />
            </div>
          </Section>

          {job && (
            <Section title="Status history">
              {(form.statusHistory || []).length > 0 ? <Timeline history={form.statusHistory} /> : (
                <p className="text-xs text-slate-500">History starts the next time this card is moved to another column.</p>
              )}
            </Section>
          )}

          <Section title="Interview rounds">
            <fieldset>
              <legend className="sr-only">Interview rounds</legend>
              {form.rounds.length === 0 && <p className="text-xs text-slate-500">No rounds logged yet.</p>}
              <div className="space-y-3">
                {form.rounds.map((r, i) => (
                  <div key={r.id} data-testid="round-row" className="space-y-2 rounded-lg bg-slate-50 p-3 dark:bg-slate-800">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-500">Round {i + 1}</span>
                      <button type="button" onClick={() => removeRound(r.id)} className="text-xs text-rose-600 hover:underline" aria-label={`Remove round ${i + 1}`}>Remove</button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input className={field} value={r.name} onChange={(e) => setRound(r.id, 'name', e.target.value)} placeholder="Name (e.g. Technical)" aria-label={`Round ${i + 1} name`} />
                      <input type="date" className={field} value={r.date} onChange={(e) => setRound(r.id, 'date', e.target.value)} aria-label={`Round ${i + 1} date`} />
                    </div>
                    <input className={field} value={r.interviewer} onChange={(e) => setRound(r.id, 'interviewer', e.target.value)} placeholder="Interviewer name(s)" aria-label={`Round ${i + 1} interviewer`} />
                    <textarea className={field + ' min-h-16'} value={r.prep} onChange={(e) => setRound(r.id, 'prep', e.target.value)} placeholder="Prep notes" aria-label={`Round ${i + 1} prep notes`} />
                  </div>
                ))}
              </div>
              <button type="button" onClick={addRound} className="mt-3 rounded-md border border-dashed border-slate-300 px-3 py-1.5 text-sm text-slate-600 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-300 dark:hover:bg-slate-800">+ Add round</button>
            </fieldset>
          </Section>
        </div>

        <footer className="flex justify-end gap-2 border-t border-slate-200 bg-white px-6 py-3 dark:border-slate-800 dark:bg-slate-900">
          <button type="button" onClick={onClose} className="rounded-md px-4 py-2 text-sm text-slate-700 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800">Cancel</button>
          <button type="submit" className="rounded-md bg-blue-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-blue-700">{job ? 'Save changes' : 'Add job'}</button>
        </footer>
      </form>
    </div>
  );
}
