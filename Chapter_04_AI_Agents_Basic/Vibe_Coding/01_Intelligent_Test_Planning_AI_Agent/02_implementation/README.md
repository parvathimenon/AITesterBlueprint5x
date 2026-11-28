# Jira Test Plan Generator

React frontend + Node/Express backend. Enter a Jira issue ID → backend reads the issue from Jira (read-only) → Groq generates a test plan following `../01_plan/Test_Plan_Template.md` → shown in the UI.

## Layout
- `src/backend` – Express API, Jira client (`jira.js`), Groq client + prompt (`llm.js`), config (`config.js`)
- `src/frontend` – React (Vite): Main page and Settings page (per `../00_design/image.png`)

## Prerequisites
Node 18+ (tested on 22).

## Configuration
The backend reads `../.env` (the project folder above `02_implementation`; the prompt mentioned `config.md`, but `.env` is what exists):
```
JIRA_BASE_URL=https://<site>.atlassian.net
JIRA_EMAIL=<email>
JIRA_TOKEN=<api token>
GROQ_API_KEY=<key>
```
Groq model: `openai/gpt-oss-120b` (fixed default; optional `GROQ_MODEL` override).
The Settings page saves edits to `src/backend/settings.local.json` (git-ignored), which overrides `.env`. Secrets are never sent to the browser; only masked values are shown. The Jira client assumes Jira Cloud (REST v2, email + API token Basic auth).
The design's "Ollama Connection" is intentionally not implemented (per instruction).

## Run
```
cd src/backend  && npm install && npm start     # http://localhost:3001
cd src/frontend && npm install && npm run dev   # http://localhost:5173
```

## Use
Open http://localhost:5173, enter an issue ID (e.g. `PROJ-123`), click Generate. Use Settings → Test Connection / Test Groq.com to check connectivity.

## Verification performed
- Frontend production build succeeds; both servers start; settings load from `.env` with masked secrets. (live)
- Groq test call succeeded with the configured key. (live)
- Input validation rejects malformed IDs. (live)
- Plan generation produced all template headings in order. (**MOCK** Jira issue, live Groq)
- Jira connection test returned **401** with the `.env` credentials, so live Jira retrieval is **unverified**.

## Known limitations
- Acceptance criteria is read only from Jira fields whose name contains "acceptance"; otherwise it is absent.
- LLM output is near-deterministic (temperature 0, seed 42) but not guaranteed identical.
- No automated test suite.
