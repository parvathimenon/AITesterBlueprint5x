import React, { useEffect, useState } from 'react';
import { api } from './api.js';

function Result({ r }) {
  if (!r) return null;
  return <p className={r.ok ? 'ok' : 'error'} role="status">{r.message}</p>;
}

export default function SettingsPage() {
  const [saved, setSaved] = useState(null);
  const [f, setF] = useState({ JIRA_BASE_URL: '', JIRA_EMAIL: '', JIRA_TOKEN: '', GROQ_API_KEY: '' });
  const [busy, setBusy] = useState('');
  const [jiraRes, setJiraRes] = useState(null);
  const [groqRes, setGroqRes] = useState(null);
  const [saveRes, setSaveRes] = useState(null);

  useEffect(() => {
    api.getSettings().then((s) => { setSaved(s); setF((x) => ({ ...x, JIRA_BASE_URL: s.JIRA_BASE_URL, JIRA_EMAIL: s.JIRA_EMAIL })); })
      .catch((e) => setSaveRes({ ok: false, message: e.message }));
  }, []);

  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  async function run(name, fn, setter) {
    if (busy) return;
    setBusy(name); setter(null);
    try { setter(await fn()); } catch (e) { setter({ ok: false, message: e.message }); } finally { setBusy(''); }
  }
  const save = () => run('save', async () => {
    const r = await api.saveSettings(f);
    setSaved(r.settings); setF((x) => ({ ...x, JIRA_TOKEN: '', GROQ_API_KEY: '' }));
    return { ok: true, message: 'Settings saved to backend/settings.local.json.' };
  }, setSaveRes);

  return (
    <div className="settings">
      <section className="card">
        <h2>JIRA Connection</h2>
        <label>URL<input value={f.JIRA_BASE_URL} onChange={set('JIRA_BASE_URL')} placeholder="https://your-site.atlassian.net" /></label>
        <label>Email<input value={f.JIRA_EMAIL} onChange={set('JIRA_EMAIL')} /></label>
        <label>Token<input type="password" value={f.JIRA_TOKEN} onChange={set('JIRA_TOKEN')} autoComplete="off"
          placeholder={saved?.JIRA_TOKEN_MASKED ? `${saved.JIRA_TOKEN_MASKED} (leave blank to keep)` : 'Not set'} /></label>
        <button disabled={!!busy} onClick={() => run('jira', () => api.testJira(f), setJiraRes)}>{busy === 'jira' ? 'Testing…' : 'Test Connection'}</button>
        <Result r={jiraRes} />
      </section>
      <section className="card">
        <h2>LLM Configuration</h2>
        <label><a href="https://console.groq.com/keys" target="_blank" rel="noreferrer">Groq.com</a> (API Key)
          <input type="password" value={f.GROQ_API_KEY} onChange={set('GROQ_API_KEY')} autoComplete="off"
            placeholder={saved?.GROQ_API_KEY_MASKED ? `${saved.GROQ_API_KEY_MASKED} (leave blank to keep)` : 'Not set'} /></label>
        <button disabled={!!busy} onClick={() => run('groq', () => api.testGroq(f), setGroqRes)}>{busy === 'groq' ? 'Testing…' : 'Test Groq.com'}</button>
        <Result r={groqRes} />
      </section>
      <div className="actions">
        <button className="primary" disabled={!!busy} onClick={save}>{busy === 'save' ? 'Saving…' : 'Save settings'}</button>
        <Result r={saveRes} />
      </div>
    </div>
  );
}
