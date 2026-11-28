// Read-only Jira client. Only issues GET requests.
export class AppError extends Error {
  constructor(status, code, message) { super(message); this.status = status; this.code = code; }
}

export const ISSUE_KEY_RE = /^[A-Z][A-Z0-9_]+-\d+$/;

export function validateIssueKey(raw) {
  const key = String(raw || '').trim().toUpperCase();
  if (!key) throw new AppError(400, 'EMPTY_ISSUE_ID', 'Enter a Jira issue ID, e.g. PROJ-123.');
  if (!ISSUE_KEY_RE.test(key)) throw new AppError(400, 'INVALID_ISSUE_ID', `"${String(raw).slice(0, 40)}" is not a valid Jira issue ID (expected format PROJ-123).`);
  return key;
}

function requireJira(cfg) {
  const missing = ['JIRA_BASE_URL', 'JIRA_EMAIL', 'JIRA_TOKEN'].filter((k) => !cfg[k]);
  if (missing.length) throw new AppError(400, 'MISSING_CONFIG', `Jira configuration missing: ${missing.join(', ')}. Set them in Settings or .env.`);
}

async function jiraGet(cfg, pathAndQuery) {
  requireJira(cfg);
  const auth = Buffer.from(`${cfg.JIRA_EMAIL}:${cfg.JIRA_TOKEN}`).toString('base64');
  let res;
  try {
    res = await fetch(`${cfg.JIRA_BASE_URL}${pathAndQuery}`, {
      headers: { Authorization: `Basic ${auth}`, Accept: 'application/json' },
      signal: AbortSignal.timeout(20000)
    });
  } catch {
    throw new AppError(502, 'NETWORK', 'Could not reach Jira. Check the base URL and your network connection.');
  }
  if (res.status === 401) throw new AppError(401, 'JIRA_AUTH', 'Jira rejected the credentials (401). Check email and API token.');
  if (res.status === 403) throw new AppError(403, 'JIRA_FORBIDDEN', 'Jira denied access (403). The account lacks permission for this resource.');
  if (res.status === 404) throw new AppError(404, 'JIRA_NOT_FOUND', 'Not found in Jira (404). The issue may not exist or you may not have access to it.');
  if (!res.ok) throw new AppError(502, 'JIRA_ERROR', `Jira returned HTTP ${res.status}.`);
  try { return await res.json(); } catch { throw new AppError(502, 'JIRA_BAD_RESPONSE', 'Jira returned a non-JSON response. Check the base URL.'); }
}

export async function testJira(cfg) {
  const me = await jiraGet(cfg, '/rest/api/2/myself');
  return { ok: true, message: `Connected to Jira as ${me.displayName || me.emailAddress || 'authenticated user'}.` };
}

const text = (v) => (typeof v === 'string' ? v : v == null ? '' : JSON.stringify(v));

export async function fetchIssue(cfg, key) {
  const j = await jiraGet(cfg, `/rest/api/2/issue/${encodeURIComponent(key)}?expand=names`);
  const f = j.fields || {};
  const names = j.names || {};
  // Acceptance criteria is usually a custom field; detect it by its name rather than guessing an ID.
  const acFields = Object.keys(names).filter((id) => /acceptance/i.test(names[id]) && f[id]);
  return {
    key: j.key,
    url: `${cfg.JIRA_BASE_URL}/browse/${j.key}`,
    summary: f.summary || '',
    description: text(f.description),
    acceptanceCriteria: acFields.map((id) => ({ field: names[id], value: text(f[id]) })),
    issueType: f.issuetype?.name || '',
    status: f.status?.name || '',
    priority: f.priority?.name || '',
    labels: f.labels || [],
    components: (f.components || []).map((c) => c.name),
    fixVersions: (f.fixVersions || []).map((v) => v.name),
    assignee: f.assignee?.displayName || '',
    reporter: f.reporter?.displayName || '',
    linkedIssues: (f.issuelinks || []).map((l) => {
      const o = l.outwardIssue || l.inwardIssue;
      return o ? `${l.type?.name || 'link'}: ${o.key} — ${o.fields?.summary || ''}` : null;
    }).filter(Boolean)
  };
}
