import React, { useEffect, useState } from 'react';
import { api, setPw } from './api.js';
import MainPage from './MainPage.jsx';
import SettingsPage from './SettingsPage.jsx';

export default function App() {
  const [page, setPage] = useState('main');
  // Main-page state is lifted so it survives navigating to Settings and back.
  const [main, setMain] = useState({ issueId: '', result: null, error: '' });
  const [locked, setLocked] = useState(false);
  const [pwIn, setPwIn] = useState('');
  const [pwErr, setPwErr] = useState('');
  useEffect(() => {
    const lock = () => setLocked(true);
    window.addEventListener('tp-auth-required', lock);
    api.authCheck().catch(() => {});
    return () => window.removeEventListener('tp-auth-required', lock);
  }, []);
  async function unlock(e) {
    e.preventDefault(); setPw(pwIn); setPwErr('');
    try { await api.authCheck(); setLocked(false); setPwIn(''); } catch { setPwErr('Incorrect password.'); }
  }
  if (locked) return (
    <div className="app"><form className="card" style={{ maxWidth: 360, margin: '80px auto' }} onSubmit={unlock}>
      <h2>Enter password</h2>
      <input type="password" value={pwIn} onChange={(e) => setPwIn(e.target.value)} aria-label="Password" autoFocus />
      {pwErr && <p className="error" role="alert">{pwErr}</p>}
      <p><button type="submit">Unlock</button></p>
    </form></div>
  );
  return (
    <div className="app">
      <header className="nav">
        <h1>Jira Test Strategy Generator</h1>
        <nav>
          <button className={page === 'main' ? 'tab active' : 'tab'} onClick={() => setPage('main')}>Main</button>
          <button className={page === 'settings' ? 'tab active' : 'tab'} onClick={() => setPage('settings')}>Settings</button>
        </nav>
      </header>
      <main>
        {page === 'main' ? <MainPage state={main} setState={setMain} /> : <SettingsPage />}
      </main>
    </div>
  );
}
