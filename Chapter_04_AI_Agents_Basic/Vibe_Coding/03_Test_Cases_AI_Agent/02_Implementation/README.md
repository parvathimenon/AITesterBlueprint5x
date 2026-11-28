# Jira Test Case Generator

React frontend + Node/Express backend. Enter a Jira issue ID → backend reads the issue from Jira (read-only) → Groq generates test cases following `../01_Plan/Test_Cases_template.md` → shown in the UI.

## Layout
- `src/backend` – Express API, Jira client (`jira.js`), Groq client + prompt (`llm.js`), config (`config.js`), bundled template (`templates/`)
- `src/frontend` – React (Vite): Main page and Settings page (per `../00_design/image.png`)

## Prerequisites
Node 18+ (tested on 22).

## Configuration
The backend reads `../../.env` (in `03_Test_Cases_AI_Agent/`):
```
JIRA_BASE_URL=https://<site>.atlassian.net
JIRA_EMAIL=<email>
JIRA_TOKEN=<api token>
GROQ_API_KEY=<key>
```
Groq model: `openai/gpt-oss-120b` (default; optional `GROQ_MODEL` override). The Settings page saves edits to `src/backend/settings.local.json` (git-ignored), which overrides `.env`. Only masked secrets reach the browser. `.env` is read at backend start-up: restart after editing it. The Jira client assumes Jira Cloud (REST v2, email + API token).
The template is bundled at `src/backend/templates/Test_Cases_template.md`; re-copy it if `01_Plan` changes.

## Run (own ports, so all three apps can run together)
```
cd src/backend  && npm install && npm start     # http://localhost:3003
cd src/frontend && npm install && npm run dev   # http://localhost:5175
```

## Use
Open http://localhost:5175, enter an issue ID (e.g. `PROJ-123`), click Generate. Settings → Test Connection / Test Groq.com check connectivity.

## Generation workflow
1. Validate the issue ID. 2. Fetch the issue (summary, description, acceptance-criteria fields, metadata, links). 3. If it has neither a description nor acceptance criteria, stop with an "insufficient requirements" error (no cases are fabricated). 4. Send the issue and template to Groq (temperature 0, seed 42). 5. Display the Markdown, including the source Jira link.
Acceptance criteria are numbered AC-1, AC-2… by order in the Jira text (stated in Section 1 of the output) for traceability. Test plan links and TS-n references are not available from Jira and are marked "Insufficient information to determine."

## Verification performed
- Servers start; settings load from `.env` with masked secrets; ID validation works. (live)
- Jira connection test and Groq connection test succeeded. (live)
- Generation against a **MOCK** Jira issue (live Groq): top-level sections matched the template in order, 2 cases generated mapped to AC-1/AC-2, no generic expected results. Content quality beyond this was only skimmed.
- **Unverified:** retrieval of a real Jira issue; the "no requirements" error path; UI click-through.

## Known limitations
- Acceptance criteria are read only from Jira fields whose name contains "acceptance".
- Output is near-deterministic, not guaranteed identical. Groq rate limits (429) surface as an error.
- Very large issues may exceed the model's output limit (max_tokens 8000).
- No automated test suite.
