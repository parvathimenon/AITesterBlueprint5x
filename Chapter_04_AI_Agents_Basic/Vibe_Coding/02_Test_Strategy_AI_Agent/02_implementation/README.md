# Jira Test Strategy Generator

React frontend + Node/Express backend. Enter a Jira issue ID → backend reads the issue from Jira (read-only) → Groq generates a test strategy following `../01_plan/Test_Strategy_Template.md` → shown in the UI.

## Layout
- `src/backend` – Express API, Jira client (`jira.js`), Groq client + prompt (`llm.js`), config (`config.js`), bundled template (`templates/`)
- `src/frontend` – React (Vite): Main page and Settings page (per `../00_design/image.png`)

## Prerequisites
Node 18+ (tested on 22).

## Configuration
The backend reads `../.env` (in `02_Test_Strategy_AI_Agent/`; the prompt mentions `config.md`, but `.env` is what exists):
```
JIRA_BASE_URL=https://<site>.atlassian.net
JIRA_EMAIL=<email>
JIRA_TOKEN=<api token>
GROQ_API_KEY=<key>
```
Groq model: `openai/gpt-oss-120b` (default; optional `GROQ_MODEL` override). The Settings page saves edits to `src/backend/settings.local.json` (git-ignored), which overrides `.env`. Only masked secrets reach the browser. `.env` is read at backend start-up: restart after editing it. Jira client assumes Jira Cloud (REST v2, email + API token).
The template is bundled at `src/backend/templates/Test_Strategy_Template.md`; re-copy it if `01_plan` changes.

## Run (ports differ from the Test Plan app so both can run together)
```
cd src/backend  && npm install && npm start     # http://localhost:3002
cd src/frontend && npm install && npm run dev   # http://localhost:5174
```

## Use
Open http://localhost:5174, enter an issue ID (e.g. `PROJ-123`), click Generate. Settings → Test Connection / Test Groq.com check connectivity.

## Verification performed
- Both servers start; settings load from `.env` with masked secrets; ID validation works. (live)
- Jira connection test succeeded; Groq connection test succeeded. (live)
- Strategy generation against a **MOCK** Jira issue — all 14 numbered sections plus the Human Review Gate matched the template in order. Retrieval of a real Jira issue is **unverified** (no issue ID supplied).

## Known limitations
- Acceptance criteria is read only from Jira fields whose name contains "acceptance".
- Output is near-deterministic (temperature 0, seed 42), not guaranteed identical.
- Groq rate limits (HTTP 429) surface as an error; retry later.
- No automated test suite.
