import React, { useRef } from 'react';
import Icon from './Icons.jsx';

const item = 'block w-full rounded-lg px-3 py-1.5 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800';

// Backup and demo-data menu. `placement`: "side" opens to the right (sidebar), "down" opens below (top bar).
export default function DataMenu({ onExport, onImport, onLoadDemo, onRemoveDemo, hasDemo, placement = 'down', showLabel = true, className = '' }) {
  const ref = useRef(null);
  const run = (fn) => () => { fn(); if (ref.current) ref.current.open = false; };
  const pos = placement === 'side' ? 'left-full bottom-0 ml-2' : 'right-0 top-full mt-1';
  return (
    <details ref={ref} className="relative">
      <summary aria-label="Data menu" title="Backup, import and demo data" className={`list-none ${className}`}>
        <Icon name="database" size={18} />{showLabel && <span>Data</span>}
      </summary>
      <div className={`absolute z-40 w-48 rounded-xl border border-slate-200 bg-white p-1 shadow-lg dark:border-slate-700 dark:bg-slate-900 ${pos}`}>
        <button className={item} onClick={run(onExport)}>Export JSON</button>
        <button className={item} onClick={run(onImport)}>Import JSON</button>
        <hr className="my-1 border-slate-200 dark:border-slate-700" />
        <button className={item} onClick={run(onLoadDemo)}>Load demo data</button>
        {hasDemo && <button className={item + ' text-rose-600 dark:text-rose-400'} onClick={run(onRemoveDemo)}>Remove demo data</button>}
      </div>
    </details>
  );
}
