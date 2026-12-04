import React, { useEffect, useMemo, useRef, useState } from 'react';
import { DndContext, DragOverlay, PointerSensor, KeyboardSensor, useSensor, useSensors } from '@dnd-kit/core';
import { COLUMNS, WORK_MODES, JOB_TYPES, cleanTags, EMAIL_RE, todayStr, addDays, reminderInfo, withStatusHistory } from './constants.js';
import { buildAttention } from './attention.js';
import Dashboard from './Dashboard.jsx';
import Calendar from './Calendar.jsx';
import Sidebar, { BottomNav, Logo } from './Sidebar.jsx';
import DataMenu from './DataMenu.jsx';
import Icon from './Icons.jsx';
import Insights from './Insights.jsx';
import { buildDemoJobs, buildDemoResumes } from './demo.js';
import FilterBar, { NO_FILTERS, activeFilterCount } from './FilterBar.jsx';
import { getAllJobs, saveJob, deleteJob, replaceAllJobs, getAllResumes, saveResume, deleteResume, replaceAllResumes } from './db.js';
import { getAiSettings, saveAiSettings, clearAiKey } from './aiSettings.js';
import AiPanel from './AiPanel.jsx';
import AiSetupModal from './AiSetupModal.jsx';
import Column from './Column.jsx';
import { CardBody } from './JobCard.jsx';
import JobModal from './JobModal.jsx';

const STATUS_IDS = COLUMNS.map((c) => c.id);
const VIEW_TITLES = { dashboard: 'Dashboard', board: 'Board', calendar: 'Calendar', insights: 'Insights' };

function useMedia(query) {
  const [m, setM] = useState(() => window.matchMedia(query).matches);
  useEffect(() => {
    const mq = window.matchMedia(query);
    const h = () => setM(mq.matches);
    mq.addEventListener('change', h);
    return () => mq.removeEventListener('change', h);
  }, [query]);
  return m;
}

export default function App() {
  const [jobs, setJobs] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [sort, setSort] = useState('newest');
  const [modal, setModal] = useState(null); // { job?, status? }
  const [toDelete, setToDelete] = useState(null);
  const [activeId, setActiveId] = useState(null);
  const [view, setView] = useState(() => { const v = localStorage.getItem('jt-view'); return ['dashboard', 'board', 'calendar', 'insights'].includes(v) ? v : 'dashboard'; });
  const [filters, setFilters] = useState(NO_FILTERS);
  const [showFilters, setShowFilters] = useState(false);
  const [resumes, setResumes] = useState([]);
  const [ai, setAi] = useState(getAiSettings);
  const [aiJobId, setAiJobId] = useState(null);
  const [setupOpen, setSetupOpen] = useState(false);
  const isDesktop = useMedia('(min-width: 768px)');
  // Sidebar: expanded by default only on wide screens (so the 6-column board keeps its width); the choice is remembered.
  const [navOpen, setNavOpen] = useState(() => { const v = localStorage.getItem('jt-nav'); return v ? v === 'open' : window.innerWidth >= 1600; });
  const [dark, setDark] = useState(() => localStorage.getItem('jt-theme') !== 'light');
  const fileRef = useRef(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
    useSensor(KeyboardSensor)
  );

  useEffect(() => {
    getAllResumes().then(setResumes).catch(() => {});
    getAllJobs().then((j) => { setJobs(j); setLoaded(true); })
      .catch(() => { setError('Could not open local storage (IndexedDB). Private browsing may block it.'); setLoaded(true); });
  }, []);

  useEffect(() => { localStorage.setItem('jt-view', view); }, [view]);
  useEffect(() => { localStorage.setItem('jt-nav', navOpen ? 'open' : 'rail'); }, [navOpen]);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', dark);
    localStorage.setItem('jt-theme', dark ? 'dark' : 'light');
  }, [dark]);

  const resumeNames = useMemo(() => [...new Set([...jobs.map((j) => j.resume), ...resumes.map((r) => r.name)].filter(Boolean))].sort(), [jobs, resumes]);

  const allTags = useMemo(() => [...new Set(jobs.flatMap((j) => j.tags || []))].sort((a, b) => a.localeCompare(b)), [jobs]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return jobs.filter((j) => {
      if (q && ![j.company, j.title, j.location, ...(j.tags || [])].some((v) => (v || '').toLowerCase().includes(q))) return false;
      if (filters.resume === '__none__' ? !!(j.resume || '').trim() : filters.resume && j.resume !== filters.resume) return false;
      if (filters.workMode && j.workMode !== filters.workMode) return false;
      if (filters.jobType && j.jobType !== filters.jobType) return false;
      if (filters.tag && !(j.tags || []).includes(filters.tag)) return false;
      if (filters.starred && !j.priority) return false;
      if (filters.overdue && reminderInfo(j)?.kind !== 'overdue') return false;
      return true;
    });
  }, [jobs, query, filters]);

  const byColumn = useMemo(() => {
    const map = Object.fromEntries(STATUS_IDS.map((id) => [id, []]));
    for (const j of visible) (map[j.status] || map.wishlist).push(j);
    for (const id of STATUS_IDS) {
      map[id].sort((a, b) => {
        if (!!a.priority !== !!b.priority) return a.priority ? -1 : 1; // starred first
        const d = (a.dateApplied || '').localeCompare(b.dateApplied || '');
        return (sort === 'newest' ? -d : d) || a.createdAt - b.createdAt;
      });
    }
    return map;
  }, [visible, sort]);

  async function persist(fn) {
    try { await fn(); setError(''); } catch { setError('Saving failed. Your last change was not stored.'); }
  }

  function handleSave(form) {
    const prev = form.id ? jobs.find((j) => j.id === form.id) : null;
    const job = withStatusHistory(prev, form.id ? form : { ...form, id: crypto.randomUUID(), createdAt: Date.now() });
    setJobs((prev) => (form.id ? prev.map((j) => (j.id === job.id ? job : j)) : [...prev, job]));
    setModal(null);
    persist(() => saveJob(job));
  }

  function patchJob(next) {
    setJobs((prev) => prev.map((j) => (j.id === next.id ? next : j)));
    persist(() => saveJob(next));
  }

  function handleSaveResume(r) {
    setResumes((prev) => (prev.some((x) => x.id === r.id) ? prev.map((x) => (x.id === r.id ? r : x)) : [...prev, r]));
    persist(() => saveResume(r));
  }

  function handleDeleteResume(id) {
    setResumes((prev) => prev.filter((x) => x.id !== id));
    persist(() => deleteResume(id));
  }

  function handleDragEnd({ active, over }) {
    setActiveId(null);
    if (!over) return;
    const job = jobs.find((j) => j.id === active.id);
    if (!job || job.status === over.id) return;
    const next = withStatusHistory(job, { ...job, status: over.id });
    setJobs((prev) => prev.map((j) => (j.id === next.id ? next : j)));
    persist(() => saveJob(next));
  }

  function toggleStar(job) {
    const next = { ...job, priority: !job.priority };
    setJobs((prev) => prev.map((j) => (j.id === next.id ? next : j)));
    persist(() => saveJob(next));
  }

  function confirmDelete() {
    const job = toDelete;
    setToDelete(null);
    setJobs((prev) => prev.filter((j) => j.id !== job.id));
    persist(() => deleteJob(job.id));
  }

  function loadDemo() {
    const existingIds = new Set(jobs.map((j) => j.id));
    const demo = buildDemoJobs().filter((j) => !existingIds.has(j.id));
    if (demo.length === 0) { setError('Demo data is already loaded.'); return; }
    if (jobs.length > 0 && !window.confirm(`Add ${demo.length} sample jobs alongside your ${jobs.length} job(s)? You can remove them later from the Data menu.`)) return;
    const next = [...jobs, ...demo];
    const taken = new Set(resumes.map((r) => r.name.toLowerCase()));
    const demoResumes = buildDemoResumes().filter((r) => !taken.has(r.name.toLowerCase()) && !resumes.some((x) => x.id === r.id));
    const nextResumes = [...resumes, ...demoResumes];
    setJobs(next);
    setResumes(nextResumes);
    persist(async () => { await replaceAllJobs(next); await replaceAllResumes(nextResumes); });
  }

  function removeDemo() {
    const n = jobs.filter((j) => j.demo).length;
    if (!window.confirm(`Remove the ${n} sample job(s)? Your own jobs are not affected.`)) return;
    const next = jobs.filter((j) => !j.demo);
    const nextResumes = resumes.filter((r) => !r.demo);
    setJobs(next);
    setResumes(nextResumes);
    persist(async () => { await replaceAllJobs(next); await replaceAllResumes(nextResumes); });
  }

  function exportJson() {
    const blob = new Blob([JSON.stringify({ version: 2, exportedAt: new Date().toISOString(), jobs, resumes }, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `job-tracker-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  async function importJson(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const data = JSON.parse(await file.text());
      const list = Array.isArray(data) ? data : data.jobs;
      if (!Array.isArray(list)) throw new Error();
      const clean = list.map((j, i) => {
        if (!j || typeof j.company !== 'string' || typeof j.title !== 'string') throw new Error();
        return {
          id: j.id || crypto.randomUUID(), company: j.company, title: j.title, url: j.url || '', resume: j.resume || '',
          dateApplied: j.dateApplied || '', salary: j.salary || '', notes: j.notes || '',
          status: STATUS_IDS.includes(j.status) ? j.status : 'wishlist', createdAt: j.createdAt || Date.now() + i,
          followUpDate: typeof j.followUpDate === 'string' ? j.followUpDate : '',
          postedDate: typeof j.postedDate === 'string' ? j.postedDate : '',
          location: typeof j.location === 'string' ? j.location : '',
          workMode: WORK_MODES.some((m) => m.id === j.workMode) ? j.workMode : '',
          jobType: JOB_TYPES.some((m) => m.id === j.jobType) ? j.jobType : '',
          contactName: typeof j.contactName === 'string' ? j.contactName : '',
          contactEmail: typeof j.contactEmail === 'string' && EMAIL_RE.test(j.contactEmail) ? j.contactEmail : '',
          priority: j.priority === true,
          demo: j.demo === true,
          jd: typeof j.jd === 'string' ? j.jd : '',
          tags: Array.isArray(j.tags) ? cleanTags(j.tags) : [],
          rounds: Array.isArray(j.rounds) ? j.rounds.map((r) => ({ id: r.id || crypto.randomUUID(), name: r.name || '', date: r.date || '', interviewer: r.interviewer || '', prep: r.prep || '' })) : [],
          statusHistory: Array.isArray(j.statusHistory) ? j.statusHistory.filter((h) => STATUS_IDS.includes(h.status)) : []
        };
      });
      const cleanResumes = Array.isArray(data.resumes)
        ? data.resumes.filter((r) => r && typeof r.name === 'string' && typeof r.text === 'string' && r.name.trim()).map((r) => ({ id: r.id || crypto.randomUUID(), name: r.name.trim(), text: r.text, updatedAt: r.updatedAt || Date.now(), demo: r.demo === true }))
        : null;
      const msg = `Replace your ${jobs.length} current job(s) with ${clean.length} from this file?` + (cleanResumes ? ` Your ${resumes.length} saved resume(s) will be replaced with ${cleanResumes.length}.` : '');
      if (!window.confirm(msg)) return;
      setJobs(clean);
      if (cleanResumes) setResumes(cleanResumes);
      persist(async () => { await replaceAllJobs(clean); if (cleanResumes) await replaceAllResumes(cleanResumes); });
    } catch {
      setError('Import failed: the file is not a valid Job Tracker JSON backup.');
    }
  }

  const attention = useMemo(() => buildAttention(jobs), [jobs]);

  function snooze(job, days) {
    const next = { ...job, followUpDate: addDays(todayStr(), days) };
    setJobs((prev) => prev.map((j) => (j.id === next.id ? next : j)));
    persist(() => saveJob(next));
  }

  const activeJob = jobs.find((j) => j.id === activeId);
  const iconBtn = 'relative inline-flex h-[34px] w-[34px] cursor-pointer items-center justify-center rounded-lg border border-slate-300 text-sm text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800';
  const btn = 'inline-flex cursor-pointer items-center whitespace-nowrap rounded-lg border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800';

  const dataMenuProps = { onExport: exportJson, onImport: () => fileRef.current?.click(), onLoadDemo: loadDemo, onRemoveDemo: removeDemo, hasDemo: jobs.some((j) => j.demo) || resumes.some((r) => r.demo) };
  const iconBtnPhone = iconBtn;

  return (
    <div className="h-full p-2 min-[1400px]:p-4">
    <div className="shell flex h-full overflow-hidden rounded-[28px] border border-slate-200 bg-slate-50/95 text-slate-900 dark:border-white/10 dark:bg-slate-950/95 dark:text-slate-100">
      {isDesktop && (
        <Sidebar view={view} onView={setView} attentionCount={attention.length} expanded={navOpen} onToggle={() => setNavOpen((o) => !o)}
          onAdd={() => setModal({ status: 'wishlist' })} onOpenSetup={() => setSetupOpen(true)} aiHasKey={!!ai.apiKey} dark={dark} onTheme={() => setDark((d) => !d)} data={dataMenuProps} />
      )}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">
      <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-slate-200 px-4 py-2.5 dark:border-white/10">
        {!isDesktop && <Logo withName={false} />}
        {view === 'board' ? (
          <div className="flex min-w-0 flex-1 flex-wrap items-center gap-2">
            <h1 className="font-display mr-1 hidden text-lg font-medium md:block">Board</h1>
            <div className="relative min-w-40 max-w-md flex-1">
              <span aria-hidden className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400">⌕</span>
              <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search company, role, location, tag…" aria-label="Search jobs"
                className="w-full rounded-xl border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-sm outline-none placeholder:text-slate-400 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/30 dark:border-slate-700 dark:bg-slate-900" />
            </div>
            <button onClick={() => setShowFilters((v) => !v)} aria-expanded={showFilters} className={btn + (showFilters ? ' bg-slate-100 dark:bg-slate-800' : '')}>
              Filters{activeFilterCount(filters) > 0 && <span data-testid="filter-badge" className="ml-1.5 rounded-full bg-blue-600 px-1.5 text-xs text-white">{activeFilterCount(filters)}</span>}
            </button>
            <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort by date" className={btn + ' bg-transparent'}>
              <option value="newest">Newest first</option>
              <option value="oldest">Oldest first</option>
            </select>
          </div>
        ) : (
          isDesktop && <h1 className="font-display text-lg font-medium" data-testid="page-title">{VIEW_TITLES[view]}</h1>
        )}
        <div className="ml-auto flex items-center gap-2">
          {!isDesktop && (<>
            <DataMenu {...dataMenuProps} placement="down" showLabel={false} className={iconBtnPhone + ' cursor-pointer'} />
            <button className={iconBtn} onClick={() => setSetupOpen(true)} data-testid="ai-setup-btn" data-has-key={ai.apiKey ? 'true' : 'false'} aria-label={ai.apiKey ? 'AI tools' : 'AI setup'} title="Groq key and resumes for the AI tools"><Icon name="sparkle" size={17} /></button>
            <button className={iconBtn} onClick={() => setDark((d) => !d)} aria-label="Toggle dark mode"><Icon name={dark ? 'sun' : 'moon'} size={17} /></button>
          </>)}
          <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" onChange={importJson} data-testid="import-input" />
          <button className={iconBtn} onClick={() => setView('dashboard')} data-testid="bell" aria-label={attention.length ? `Needs attention: ${attention.length}` : 'Nothing needs attention'} title={attention.length ? `${attention.length} need attention` : 'Nothing needs attention'}>
            <Icon name="bell" size={17} />
            {attention.length > 0 && <span data-testid="bell-dot" className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-[#ef4444] ring-2 ring-slate-50 dark:ring-slate-950" />}
          </button>
          {!isDesktop && <button className={iconBtn + ' bg-blue-600 text-white hover:bg-blue-700 dark:border-transparent'} onClick={() => setModal({ status: 'wishlist' })} aria-label="+ Add job"><Icon name="plus" size={18} /></button>}
        </div>
      </header>

      {jobs.some((j) => j.demo) && (
        <div data-testid="demo-banner" className="flex items-center justify-between gap-3 border-b border-blue-200 bg-blue-50 px-4 py-1.5 text-xs text-blue-800 dark:border-blue-900 dark:bg-blue-950/30 dark:text-blue-200">
          <span>Sample data is loaded (fictional companies). Try dragging cards, opening Insights, or filtering.</span>
          <button onClick={removeDemo} className="rounded-md px-2 py-0.5 font-medium underline hover:bg-blue-100 dark:hover:bg-blue-900/40">Remove demo data</button>
        </div>
      )}

      {view === 'board' && showFilters && <FilterBar filters={filters} setFilters={setFilters} resumes={resumeNames} tags={allTags} shown={visible.length} total={jobs.length} />}

      {error && <div role="alert" className="bg-rose-50 px-4 py-2 text-sm text-rose-700 dark:bg-rose-950 dark:text-rose-300">{error}</div>}

      {view === 'board' && attention.length > 0 && (
        <section aria-label="Needs attention" data-testid="attention" className="flex items-center gap-3 border-b border-amber-200/70 bg-amber-50 px-4 py-1.5 dark:border-slate-800 dark:bg-amber-950/20">
          <p className="shrink-0 text-xs font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">Needs attention · {attention.length}</p>
          <ul className="thin-scroll flex min-w-0 flex-1 gap-2 overflow-x-auto py-0.5">
            {attention.map((it, i) => (
              <li key={it.job.id + it.kind + i} data-testid="attention-item" className="flex shrink-0 items-center gap-2 rounded-full border border-amber-200 bg-white px-3 py-0.5 text-xs dark:border-slate-700 dark:bg-slate-800">
                <button onClick={() => setModal({ job: it.job })} className="text-left hover:underline">
                  <strong>{it.job.company}</strong> · {it.label}
                </button>
                {it.kind !== 'interview' && <button onClick={() => snooze(it.job, 3)} className="rounded-full bg-slate-100 px-2 text-slate-600 hover:bg-slate-200 dark:bg-slate-700 dark:text-slate-200" title="Set follow-up date to 3 days from today">Snooze 3d</button>}
              </li>
            ))}
          </ul>
        </section>
      )}

      <main className={`thin-scroll min-h-0 flex-1 p-3 min-[1400px]:p-4 ${view === 'board' ? 'overflow-x-auto' : 'overflow-y-auto'}`}>
        {!loaded ? <p className="text-sm text-slate-500">Loading…</p> : view === 'insights' ? <Insights jobs={jobs} /> : view === 'calendar' ? <Calendar jobs={jobs} onOpenJob={(job) => setModal({ job })} /> : view === 'dashboard' ? (
          <Dashboard jobs={jobs} resumes={resumes} ai={ai} attention={attention} onNavigate={setView} onOpenJob={(job) => setModal({ job })}
            onAdd={() => setModal({ status: 'wishlist' })} onSnooze={snooze} onOpenSetup={() => setSetupOpen(true)} onLoadDemo={loadDemo} />
        ) : (
          <DndContext sensors={sensors} onDragStart={(e) => setActiveId(e.active.id)} onDragEnd={handleDragEnd} onDragCancel={() => setActiveId(null)}>
            {jobs.length === 0 && (
              <div data-testid="welcome" className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-blue-200 bg-blue-50 px-4 py-3 text-sm dark:border-blue-900 dark:bg-blue-950/30">
                <div>
                  <p className="font-semibold text-blue-900 dark:text-blue-100">Track your first application</p>
                  <p className="text-blue-800/80 dark:text-blue-200/80">Add a job, then drag the card across the columns as it progresses. Everything is saved in this browser.</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setModal({ status: 'applied' })} className="rounded-lg bg-blue-600 px-3 py-1.5 font-medium text-white hover:bg-blue-700">Add your first job</button>
                  <button onClick={loadDemo} className={btn} data-testid="load-demo">Load demo data</button>
                  <button onClick={() => fileRef.current?.click()} className={btn}>Import backup</button>
                </div>
              </div>
            )}
            <div className="flex h-full min-h-[420px] gap-3">
              {COLUMNS.map((c) => (
                <Column key={c.id} col={c} jobs={byColumn[c.id]} onAdd={(status) => setModal({ status })}
                  onEdit={(job) => setModal({ job })} onDelete={setToDelete} onToggleStar={toggleStar} onAi={(job) => setAiJobId(job.id)} />
              ))}
            </div>
            <DragOverlay>{activeJob ? <CardBody job={activeJob} dragging /> : null}</DragOverlay>
          </DndContext>
        )}
      </main>

      {modal && <JobModal key={modal.job?.id || 'new'} job={modal.job} defaultStatus={modal.status} resumes={resumeNames} allTags={allTags} onSave={handleSave} onClose={() => setModal(null)} />}

      {aiJobId && jobs.find((j) => j.id === aiJobId) && (
        <AiPanel key={aiJobId} job={jobs.find((j) => j.id === aiJobId)} resumes={resumes} ai={ai} onSaveJob={patchJob}
          onClose={() => setAiJobId(null)} onOpenSetup={() => setSetupOpen(true)} />
      )}
      {setupOpen && (
        <AiSetupModal ai={ai} resumes={resumes} onClose={() => setSetupOpen(false)}
          onSaveAi={(s) => { saveAiSettings(s); setAi(getAiSettings()); }} onClearKey={() => { clearAiKey(); setAi(getAiSettings()); }}
          onSaveResume={handleSaveResume} onDeleteResume={handleDeleteResume} />
      )}

      {toDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div role="alertdialog" aria-label="Confirm delete" className="w-full max-w-sm rounded-lg bg-white p-5 shadow-xl dark:bg-slate-900">
            <p className="text-sm">Delete <strong>{toDelete.title}</strong> at <strong>{toDelete.company}</strong>? This cannot be undone.</p>
            <div className="mt-4 flex justify-end gap-2">
              <button className={btn} onClick={() => setToDelete(null)}>Cancel</button>
              <button className="rounded-md bg-rose-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-rose-700" onClick={confirmDelete}>Delete</button>
            </div>
          </div>
        </div>
      )}
      {!isDesktop && <BottomNav view={view} onView={setView} attentionCount={attention.length} />}
      </div>
    </div>
    </div>
  );
}
