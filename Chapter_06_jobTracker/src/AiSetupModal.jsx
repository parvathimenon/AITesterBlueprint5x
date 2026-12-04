import React, { useEffect, useState } from 'react';
import { callGroq } from './ai.js';
import { DEFAULT_MODEL, maskKey } from './aiSettings.js';

const field = 'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 dark:border-slate-600 dark:bg-slate-800 dark:text-slate-100';
const lbl = 'block text-sm font-medium text-slate-700 dark:text-slate-300';
const btn = 'rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-800';
const MAX_FILE = 200 * 1024;

export default function AiSetupModal({ ai, onSaveAi, onClearKey, resumes, onSaveResume, onDeleteResume, onClose }) {
  const [key, setKey] = useState('');
  const [model, setModel] = useState(ai.model);
  const [busy, setBusy] = useState(false);
  const [keyMsg, setKeyMsg] = useState(null);
  // resume form
  const [editId, setEditId] = useState(null);
  const [name, setName] = useState('');
  const [text, setText] = useState('');
  const [rErr, setRErr] = useState('');

  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const effectiveKey = key.trim() || ai.apiKey;

  function saveKey() {
    onSaveAi({ apiKey: effectiveKey, model });
    setKey('');
    setKeyMsg({ ok: true, text: 'Saved in this browser.' });
  }

  async function testKey() {
    if (busy) return;
    if (!effectiveKey) { setKeyMsg({ ok: false, text: 'Enter your Groq API key first.' }); return; }
    setBusy(true); setKeyMsg(null);
    try {
      await callGroq({ apiKey: effectiveKey, model: model.trim() || DEFAULT_MODEL, messages: [{ role: 'user', content: 'Reply with OK.' }], maxTokens: 50 });
      setKeyMsg({ ok: true, text: `Key works. Model ${model.trim() || DEFAULT_MODEL} responded.` });
    } catch (e) { setKeyMsg({ ok: false, text: e.message }); } finally { setBusy(false); }
  }

  async function onFile(e) {
    const f = e.target.files?.[0];
    e.target.value = '';
    if (!f) return;
    if (f.size > MAX_FILE) { setRErr('That file is larger than 200 KB. Paste the text instead.'); return; }
    if (!/\.(txt|md|markdown)$/i.test(f.name)) { setRErr('Only .txt and .md files are supported. For PDF or Word, copy the text and paste it.'); return; }
    setText(await f.text());
    if (!name.trim()) setName(f.name.replace(/\.[^.]+$/, ''));
    setRErr('');
  }

  function submitResume(e) {
    e.preventDefault();
    const n = name.trim();
    if (!n) { setRErr('Give the resume a name, e.g. QA_Lead_Resume.'); return; }
    if (!text.trim()) { setRErr('Paste the resume text or upload a .txt/.md file.'); return; }
    if (resumes.some((r) => r.id !== editId && r.name.toLowerCase() === n.toLowerCase())) { setRErr('A resume with this name already exists.'); return; }
    onSaveResume({ id: editId || crypto.randomUUID(), name: n, text: text.trim(), updatedAt: Date.now(), demo: false });
    setEditId(null); setName(''); setText(''); setRErr('');
  }

  const startEdit = (r) => { setEditId(r.id); setName(r.name); setText(r.text); setRErr(''); };

  return (
    <div className="fixed inset-0 z-40 flex justify-end bg-slate-900/50" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-label="AI setup" className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl dark:bg-slate-900">
        <header className="flex items-center justify-between border-b border-slate-200 px-6 py-4 dark:border-slate-800">
          <h2 className="font-display text-xl font-medium">AI setup</h2>
          <button type="button" onClick={onClose} aria-label="Close" className="rounded-md px-2 py-1 text-xl leading-none text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">×</button>
        </header>
        <div className="thin-scroll flex-1 space-y-6 overflow-y-auto px-6 py-5">
          <section className="space-y-3">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">Groq connection</h3>
            <label className={lbl}>Groq API key
              <input type="password" autoComplete="off" className={field + ' mt-1'} value={key} onChange={(e) => setKey(e.target.value)}
                placeholder={ai.apiKey ? `${maskKey(ai.apiKey)} (saved — leave blank to keep)` : 'gsk_…'} />
            </label>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Get a free key at <a className="text-blue-600 underline dark:text-blue-400" href="https://console.groq.com/keys" target="_blank" rel="noreferrer">console.groq.com/keys</a>.
              Your key is stored only in this browser and is sent only to api.groq.com.
            </p>
            <label className={lbl}>Model
              <input className={field + ' mt-1'} value={model} onChange={(e) => setModel(e.target.value)} placeholder={DEFAULT_MODEL} />
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" className={btn} onClick={saveKey} disabled={!effectiveKey}>Save</button>
              <button type="button" className={btn} onClick={testKey} disabled={busy}>{busy ? 'Testing…' : 'Test key'}</button>
              {ai.apiKey && <button type="button" className={btn + ' text-rose-600'} onClick={() => { onClearKey(); setKeyMsg({ ok: true, text: 'Key removed from this browser.' }); }}>Remove key</button>}
            </div>
            {keyMsg && <p role="status" className={`text-sm ${keyMsg.ok ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>{keyMsg.text}</p>}
            <p className="rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800 dark:bg-amber-950/30 dark:text-amber-200">
              Privacy: when you run an AI tool, the job description and the selected resume text are sent to Groq to generate the answer. Nothing is sent otherwise.
            </p>
          </section>

          <section className="space-y-3 border-t border-slate-200 pt-5 dark:border-slate-800">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">My resumes <span className="font-normal normal-case">(stored in this browser)</span></h3>
            {resumes.length === 0 && <p className="text-sm text-slate-500">No resumes yet. Add one below, using the same name you pick under "Resume used" on a job.</p>}
            <ul className="space-y-2" data-testid="resume-list">
              {resumes.map((r) => (
                <li key={r.id} className="flex items-center justify-between rounded-md border border-slate-200 px-3 py-2 text-sm dark:border-slate-700">
                  <span><strong>{r.name}</strong> <span className="text-xs text-slate-500">· {r.text.length.toLocaleString()} characters{r.demo ? ' · sample' : ''}</span></span>
                  <span className="flex gap-3 text-xs">
                    <button type="button" onClick={() => startEdit(r)} className="text-blue-600 hover:underline dark:text-blue-400">Edit</button>
                    <button type="button" onClick={() => { if (window.confirm(`Delete resume "${r.name}"? Jobs that use this name are not changed.`)) onDeleteResume(r.id); }} className="text-rose-600 hover:underline dark:text-rose-400">Delete</button>
                  </span>
                </li>
              ))}
            </ul>
            <form onSubmit={submitResume} className="space-y-3 rounded-lg bg-slate-50 p-3 dark:bg-slate-800/60">
              <p className="text-sm font-medium">{editId ? 'Edit resume' : 'Add a resume'}</p>
              <input className={field} value={name} onChange={(e) => setName(e.target.value)} placeholder="Resume name, e.g. QA_Lead_Resume" aria-label="Resume name" />
              <textarea className={field + ' min-h-40 font-mono text-xs'} value={text} onChange={(e) => setText(e.target.value)} placeholder="Paste your resume text here…" aria-label="Resume text" />
              <div className="flex flex-wrap items-center gap-2">
                <label className={btn + ' cursor-pointer'}>Upload .txt / .md<input type="file" accept=".txt,.md,.markdown,text/plain,text/markdown" className="hidden" onChange={onFile} data-testid="resume-file" /></label>
                <button type="submit" className="rounded-md bg-blue-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-blue-700">{editId ? 'Save resume' : 'Add resume'}</button>
                {editId && <button type="button" className={btn} onClick={() => { setEditId(null); setName(''); setText(''); setRErr(''); }}>Cancel edit</button>}
              </div>
              {rErr && <p role="alert" className="text-xs text-rose-600 dark:text-rose-400">{rErr}</p>}
            </form>
          </section>
        </div>
      </div>
    </div>
  );
}
