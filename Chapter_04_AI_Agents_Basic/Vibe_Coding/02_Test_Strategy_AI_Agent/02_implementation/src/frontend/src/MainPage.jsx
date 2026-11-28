import React, { useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { api } from './api.js';

export default function MainPage({ state, setState }) {
  const [loading, setLoading] = useState(false);
  const { issueId, result, error } = state;
  const patch = (p) => setState((s) => ({ ...s, ...p }));

  async function submit(e) {
    e.preventDefault();
    if (loading) return; // prevent duplicate submissions
    if (!issueId.trim()) { patch({ error: 'Enter a Jira issue ID, e.g. PROJ-123.' }); return; }
    setLoading(true); patch({ error: '' });
    try {
      const r = await api.generate(issueId);
      patch({ result: r });
    } catch (err) {
      patch({ error: err.message }); // input and previous result are preserved
    } finally { setLoading(false); }
  }

  return (
    <section className="card main">
      <h2>Reply with Test Strategy</h2>
      <div className="reply" aria-live="polite">
        {loading && <p className="status"><span className="spinner" /> Retrieving the Jira issue and generating the test strategy…</p>}
        {!loading && error && <p className="error" role="alert">{error}</p>}
        {!loading && !result && !error && <p className="muted">No test strategy yet. Enter a Jira issue ID below to generate one.</p>}
        {result && (
          <>
            <p className="source">Source: <a href={result.source.url} target="_blank" rel="noreferrer">{result.source.key}</a> — {result.source.summary} · model {result.source.model}</p>
            <div className="md"><ReactMarkdown remarkPlugins={[remarkGfm]}>{result.strategy}</ReactMarkdown></div>
          </>
        )}
      </div>
      <form className="prompt" onSubmit={submit}>
        <input value={issueId} onChange={(e) => patch({ issueId: e.target.value })} placeholder="Prompt (JIRA Ticket) — e.g. PROJ-123" aria-label="Jira issue ID" disabled={loading} />
        <button type="submit" disabled={loading}>{loading ? 'Generating…' : 'Generate'}</button>
      </form>
    </section>
  );
}
