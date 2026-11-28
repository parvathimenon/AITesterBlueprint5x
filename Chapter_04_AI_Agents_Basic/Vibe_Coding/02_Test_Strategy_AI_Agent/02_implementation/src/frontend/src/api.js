const KEY = 'tp_app_password';
export const getPw = () => sessionStorage.getItem(KEY) || '';
export const setPw = (v) => sessionStorage.setItem(KEY, v);
export const clearPw = () => sessionStorage.removeItem(KEY);

async function call(method, url, body) {
  let res;
  try {
    res = await fetch(url, { method, headers: { 'Content-Type': 'application/json', 'x-app-password': getPw() }, body: body ? JSON.stringify(body) : undefined });
  } catch {
    throw new Error('Cannot reach the backend. Is it running on port 3002?');
  }
  let data = {};
  try { data = await res.json(); } catch { /* ignore */ }
  if (res.status === 401 && data.code === 'APP_AUTH') { window.dispatchEvent(new Event('tp-auth-required')); throw new Error('Password required.'); }
  if (!res.ok) throw new Error(data.error || `Request failed (HTTP ${res.status}).`);
  return data;
}
export const api = {
  authCheck: () => call('GET', '/api/auth-check'),
  getSettings: () => call('GET', '/api/settings'),
  saveSettings: (b) => call('PUT', '/api/settings', b),
  testJira: (b) => call('POST', '/api/settings/test-jira', b),
  testGroq: (b) => call('POST', '/api/settings/test-groq', b),
  generate: (issueId) => call('POST', '/api/test-strategy', { issueId })
};
