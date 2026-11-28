import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const here = path.dirname(fileURLToPath(import.meta.url));
// .env lives in the project folder two levels above 02_implementation/src/backend
export const ENV_PATH = path.resolve(here, '../../../.env');
// Bundled copy so the template ships with the deployment (source of truth: ../01_plan/Test_Strategy_Template.md)
export const TEMPLATE_PATH = path.resolve(here, 'templates/Test_Strategy_Template.md');
export const IS_SERVERLESS = !!process.env.VERCEL;
const OVERRIDES_PATH = path.resolve(here, 'settings.local.json');
export const DEFAULT_GROQ_MODEL = 'openai/gpt-oss-120b';

const fromEnv = process.env.VERCEL ? process.env : (fs.existsSync(ENV_PATH) ? dotenv.parse(fs.readFileSync(ENV_PATH)) : {});

function readOverrides() {
  try { return JSON.parse(fs.readFileSync(OVERRIDES_PATH, 'utf8')); } catch { return {}; }
}

// Saved settings (settings.local.json) win over .env values.
export function getConfig() {
  const o = readOverrides();
  const pick = (k) => (o[k] !== undefined && o[k] !== '' ? o[k] : fromEnv[k] || '');
  return {
    JIRA_BASE_URL: pick('JIRA_BASE_URL').replace(/\/+$/, ''),
    JIRA_EMAIL: pick('JIRA_EMAIL'),
    JIRA_TOKEN: pick('JIRA_TOKEN'),
    GROQ_API_KEY: pick('GROQ_API_KEY'),
    GROQ_MODEL: pick('GROQ_MODEL') || DEFAULT_GROQ_MODEL
  };
}

export function saveOverrides(partial) {
  const next = { ...readOverrides() };
  for (const k of ['JIRA_BASE_URL', 'JIRA_EMAIL', 'JIRA_TOKEN', 'GROQ_API_KEY']) {
    if (typeof partial[k] === 'string' && partial[k].trim() !== '') next[k] = partial[k].trim();
  }
  fs.writeFileSync(OVERRIDES_PATH, JSON.stringify(next, null, 2), { mode: 0o600 });
}

export const loadTemplate = () => fs.readFileSync(TEMPLATE_PATH, 'utf8');
