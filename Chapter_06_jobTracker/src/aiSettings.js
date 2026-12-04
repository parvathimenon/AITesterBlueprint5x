// The Groq key lives only in this browser's localStorage and is sent only to api.groq.com.
const KEY = 'jt-ai';
export const DEFAULT_MODEL = 'openai/gpt-oss-120b';

export function getAiSettings() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || '{}');
    return { apiKey: typeof v.apiKey === 'string' ? v.apiKey : '', model: (typeof v.model === 'string' && v.model.trim()) || DEFAULT_MODEL };
  } catch { return { apiKey: '', model: DEFAULT_MODEL }; }
}
export function saveAiSettings({ apiKey, model }) {
  localStorage.setItem(KEY, JSON.stringify({ apiKey: apiKey.trim(), model: (model || '').trim() || DEFAULT_MODEL }));
}
export function clearAiKey() {
  const cur = getAiSettings();
  localStorage.setItem(KEY, JSON.stringify({ apiKey: '', model: cur.model }));
}
export const maskKey = (k) => (k ? `••••••••${k.slice(-4)}` : '');
