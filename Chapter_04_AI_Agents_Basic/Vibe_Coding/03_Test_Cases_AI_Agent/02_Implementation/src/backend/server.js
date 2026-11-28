import express from 'express';
import crypto from 'node:crypto';
import { getConfig, saveOverrides, loadTemplate, DEFAULT_GROQ_MODEL, IS_SERVERLESS } from './config.js';
import { AppError, validateIssueKey, fetchIssue, testJira } from './jira.js';
import { generateTestCases, testGroq } from './llm.js';

const app = express();
app.use(express.json({ limit: '100kb' }));

// Optional shared-password gate: enforced on every /api route when APP_PASSWORD is set.
const sha = (v) => crypto.createHash('sha256').update(String(v || '')).digest();
app.use('/api', (req, res, next) => {
  const pw = process.env.APP_PASSWORD;
  if (!pw) return next();
  if (crypto.timingSafeEqual(sha(req.get('x-app-password')), sha(pw))) return next();
  res.status(401).json({ ok: false, code: 'APP_AUTH', error: 'Password required or incorrect.' });
});
app.get('/api/auth-check', (_req, res) => res.json({ ok: true }));

const mask = (s) => (s ? '••••••••' + s.slice(-4) : '');
const view = () => {
  const c = getConfig();
  return {
    JIRA_BASE_URL: c.JIRA_BASE_URL, JIRA_EMAIL: c.JIRA_EMAIL,
    JIRA_TOKEN_MASKED: mask(c.JIRA_TOKEN), GROQ_API_KEY_MASKED: mask(c.GROQ_API_KEY),
    GROQ_MODEL: c.GROQ_MODEL
  };
};
// Merge form values over saved config; blank secret fields keep the stored secret.
const merged = (body = {}) => {
  const c = getConfig();
  for (const k of ['JIRA_BASE_URL', 'JIRA_EMAIL', 'JIRA_TOKEN', 'GROQ_API_KEY']) {
    if (typeof body[k] === 'string' && body[k].trim()) c[k] = body[k].trim();
  }
  c.JIRA_BASE_URL = c.JIRA_BASE_URL.replace(/\/+$/, '');
  return c;
};

const wrap = (fn) => async (req, res) => {
  try { res.json(await fn(req)); }
  catch (e) {
    if (!(e instanceof AppError)) console.error('Unexpected error:', e.message);
    const err = e instanceof AppError ? e : new AppError(500, 'INTERNAL', 'Unexpected server error.');
    res.status(err.status).json({ ok: false, code: err.code, error: err.message });
  }
};

app.get('/api/settings', (_req, res) => res.json(view()));
app.put('/api/settings', wrap((req) => {
  if (IS_SERVERLESS) throw new AppError(400, 'READ_ONLY', 'Settings cannot be saved on this deployment. Set environment variables in Vercel instead.');
  saveOverrides(req.body || {}); return { ok: true, settings: view() }; }));
app.post('/api/settings/test-jira', wrap((req) => testJira(merged(req.body))));
app.post('/api/settings/test-groq', wrap((req) => testGroq(merged(req.body))));

app.post('/api/test-cases', wrap(async (req) => {
  const key = validateIssueKey(req.body?.issueId);
  const cfg = getConfig();
  const issue = await fetchIssue(cfg, key);
  if (!issue.description.trim() && !issue.acceptanceCriteria.length) throw new AppError(422, 'INSUFFICIENT_REQUIREMENTS', `${issue.key} has no description or acceptance criteria, so there are no documented requirements to generate test cases from.`);
  let testCases;
  try { testCases = await generateTestCases(cfg, loadTemplate(), issue); }
  catch (e) { if (e instanceof AppError) throw e; throw new AppError(500, 'GENERATION_FAILED', 'Test case generation failed.'); }
  return { ok: true, testCases, source: { key: issue.key, url: issue.url, summary: issue.summary, model: cfg.GROQ_MODEL } };
}));

export default app;
if (!process.env.VERCEL) {
  const port = process.env.PORT || 3003;
  app.listen(port, () => console.log(`Backend listening on http://localhost:${port} (default model ${DEFAULT_GROQ_MODEL})`));
}
