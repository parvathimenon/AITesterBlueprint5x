import React from 'react';
import Icon from './Icons.jsx';
import DataMenu from './DataMenu.jsx';

export const VIEWS = [
  { id: 'dashboard', label: 'Dashboard', icon: 'grid' },
  { id: 'board', label: 'Board', icon: 'board' },
  { id: 'calendar', label: 'Calendar', icon: 'calendar' },
  { id: 'insights', label: 'Insights', icon: 'chart' }
];

export function Logo({ withName = true }) {
  return (
    <div className="flex items-center gap-2.5">
      <span aria-hidden className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#f7a08b] to-[#dc5a42] text-white shadow-sm"><Icon name="logo" size={19} /></span>
      {withName && <span className="font-display text-lg font-medium tracking-tight">Job Tracker</span>}
    </div>
  );
}

const navBtn = (active) => `group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${active
  ? 'bg-[#f08a74]/15 text-[#c9472f] dark:text-[#f4a08c]'
  : 'text-slate-600 hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white'}`;
const actBtn = 'flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm text-slate-600 hover:bg-slate-200/60 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-slate-800/70 dark:hover:text-white';

export default function Sidebar({ view, onView, attentionCount, expanded, onToggle, onAdd, onOpenSetup, aiHasKey, dark, onTheme, data }) {
  const rail = !expanded;
  return (
    <aside data-testid="sidebar" data-expanded={expanded ? 'true' : 'false'} aria-label="Sidebar"
      className={`relative z-20 flex shrink-0 flex-col border-r border-slate-200 bg-slate-100/70 py-4 transition-[width] duration-200 dark:border-white/10 dark:bg-slate-900/40 ${expanded ? 'w-56 px-3' : 'w-[68px] px-2.5'}`}>
      <div className={`mb-5 flex items-center ${rail ? 'justify-center' : 'px-1'}`}><Logo withName={expanded} /></div>

      <nav aria-label="Main" className="space-y-1">
        {VIEWS.map((v) => (
          <button key={v.id} type="button" onClick={() => onView(v.id)} aria-pressed={view === v.id} aria-label={v.label} title={v.label}
            data-testid={`nav-${v.id}`} className={navBtn(view === v.id) + (rail ? ' justify-center px-0' : '')}>
            <Icon name={v.icon} size={20} className="shrink-0" />
            {expanded && <span>{v.label}</span>}
            {v.id === 'dashboard' && attentionCount > 0 && (
              <span data-testid="nav-badge" className={`rounded-full bg-[#ef4444] px-1.5 text-[11px] font-semibold leading-5 text-white ${rail ? 'absolute right-1 top-0.5' : 'ml-auto'}`}>{attentionCount}</span>
            )}
          </button>
        ))}
      </nav>

      <div className="mt-auto space-y-1 pt-6">
        <button type="button" onClick={onAdd} aria-label="+ Add job" title="Add job"
          className={`flex w-full items-center gap-2 rounded-xl bg-blue-600 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-blue-700 ${rail ? 'justify-center px-0' : 'px-3'}`}>
          <Icon name="plus" size={18} />{expanded && <span>Add job</span>}
        </button>
        <button type="button" onClick={onOpenSetup} data-testid="ai-setup-btn" data-has-key={aiHasKey ? 'true' : 'false'}
          aria-label={aiHasKey ? 'AI tools' : 'AI setup'} title="Groq key and resumes for the AI tools" className={actBtn + (rail ? ' justify-center px-0' : '')}>
          <Icon name="sparkle" size={19} className="shrink-0" />{expanded && <span>{aiHasKey ? 'AI tools' : 'AI setup'}</span>}
        </button>
        <DataMenu {...data} placement="side" showLabel={expanded} className={actBtn + ' cursor-pointer' + (rail ? ' justify-center px-0' : '')} />
        <button type="button" onClick={onTheme} aria-label="Toggle dark mode" title={dark ? 'Switch to light mode' : 'Switch to dark mode'} className={actBtn + (rail ? ' justify-center px-0' : '')}>
          <Icon name={dark ? 'sun' : 'moon'} size={19} className="shrink-0" />{expanded && <span>{dark ? 'Light mode' : 'Dark mode'}</span>}
        </button>
        <button type="button" onClick={onToggle} aria-label={expanded ? 'Collapse sidebar' : 'Expand sidebar'} title={expanded ? 'Collapse sidebar' : 'Expand sidebar'} data-testid="sidebar-toggle"
          className={actBtn + ' text-slate-400' + (rail ? ' justify-center px-0' : '')}>
          <Icon name={expanded ? 'left' : 'right'} size={19} className="shrink-0" />{expanded && <span>Collapse</span>}
        </button>
      </div>
    </aside>
  );
}

// Phone layout: tab bar at the bottom instead of a sidebar.
export function BottomNav({ view, onView, attentionCount }) {
  return (
    <nav aria-label="Main" data-testid="bottom-nav" className="grid grid-cols-4 border-t border-slate-200 bg-slate-50/95 dark:border-white/10 dark:bg-slate-950/95">
      {VIEWS.map((v) => (
        <button key={v.id} type="button" onClick={() => onView(v.id)} aria-pressed={view === v.id} aria-label={v.label} data-testid={`nav-${v.id}`}
          className={`relative flex flex-col items-center gap-0.5 py-2 text-[11px] font-medium ${view === v.id ? 'text-[#c9472f] dark:text-[#f4a08c]' : 'text-slate-500 dark:text-slate-400'}`}>
          <Icon name={v.icon} size={20} />{v.label}
          {v.id === 'dashboard' && attentionCount > 0 && <span data-testid="nav-badge" className="absolute right-[28%] top-1 rounded-full bg-[#ef4444] px-1.5 text-[10px] font-semibold leading-4 text-white">{attentionCount}</span>}
        </button>
      ))}
    </nav>
  );
}
