# Job Tracker

A local-first job application tracker: a Kanban board, reminders, interview tracking, funnel insights, and optional AI tools (JD-to-resume match, best-resume pick, interview questions, recruiter messages) that run with **your own Groq key**.

**Live:** https://job-tracker-rho-seven-47.vercel.app  
Click **Load demo data** on the empty board to explore with fictional jobs and resumes.

## Key features

- **Command-center dashboard:** A focus card, interview-rate ring, response and offer funnel, pipeline timeline and upcoming interviews, all powered by your application data.
- **Drag-and-drop board:** Move jobs through 6 stages, from Wishlist to Rejected, with a status timeline recorded each time a job moves.
- **AI tools powered by Groq:** JD-to-resume matching, best-resume recommendations, tailored interview questions, and recruiter, referral, follow-up and thank-you messages. Bring your own Groq API key to enable AI features.
- **Evidence-backed match score:** Get a 0–100 score for any job, with matched and missing requirements, supported by resume evidence and verification indicators (✓ / ≈ / ⚠). Requires a job description, a resume and your Groq key.
- **Smart reminders:** Track follow-up dates with overdue and due-today badges, 7+ day application nudges, one-click 3-day snooze, and a notification bell with an attention list.
- **Calendar with .ics export:** A monthly view of interviews, follow-ups and applications, with export of upcoming events as a standard .ics file you can import into Google Calendar, Apple Calendar or Outlook, including optional alarms.
- **Interview tracker:** Log every round with dates, interviewer details and preparation notes, and see upcoming rounds directly on job cards.
- **Resume analytics:** Save multiple named resume versions and compare their application and interview performance in Insights.
- **Timing insights:** Track days to first response, posting-to-application time, interview-to-offer time and applications inactive for 14+ days.
- **Recruiter and referral contacts:** Store contact names and email addresses against each job, with one-click email access.
- **Detailed job profiles and filters:** Track location, work mode, job type, priority, tags, posting date and job description, with filters for resume, work mode, job type, tags, starred jobs and overdue follow-ups.
- **Local-first data storage:** No application backend or account required. Jobs and resumes are stored locally in your browser using IndexedDB. AI processing uses Groq when requested.
- **Easy to try and back up:** Load removable demo data, export your application data as JSON and restore it later, including saved resumes.

![Dashboard](docs/dashboard.png)

| Board | Insights |
|---|---|
| ![Board](docs/board.png) | ![Insights](docs/insights.png) |

| Status history on a card | AI JD match (real Groq output) | Light theme |
|---|---|---|
| ![Timeline](docs/timeline.png) | ![AI match](docs/ai-match.png) | ![Light](docs/dashboard-light.png) |

## Feature details

**Navigation**
- A collapsible left sidebar (Dashboard, Board, Calendar, Insights) with an attention badge, plus Add job, AI setup, Data menu and theme toggle at the bottom. It is an icon rail on laptops so the six-column board keeps its width, expanded by default on wide screens (1600px+), and remembers your choice. On phones it becomes a bottom tab bar.

**Dashboard** (home)
- A "command center" of cards built from your own data: Today's focus (the most urgent follow-up or interview), an interview-rate ring, the application funnel, a pipeline timeline, upcoming interviews, resume performance, timing, AI status, and a Needs attention list with Snooze.
- Dark theme by default (deep navy with a coral accent and serif headings), plus a warm cream light theme. Fonts are bundled with the app, so no external font requests are made.

**Board**
- Six columns (Wishlist, Applied, Follow-up, Interview, Offer, Rejected) with drag and drop, per-column counts, independent scrolling, and a status-colour accent on each card.
- Add, edit and delete (with confirmation) jobs; click a card to edit.
- Fields: company, role, LinkedIn URL, resume used, date applied, job posting date, salary, location, work mode, job type, contact person and email, priority star, tags, notes, job description.
- Search (company, role, location, tags), sort by date, and filters for resume, work mode, job type, tag, starred, and overdue follow-up.
- Light/dark mode, JSON export/import (including resumes), demo data you can remove again.

**Calendar**
- Month view of your interview rounds, follow-up dates and (optionally) application dates, with overdue follow-ups in red, a phone-friendly agenda list, and a week that starts on the day your locale uses.
- **Export to .ics**: downloads your upcoming events as an iCalendar file you can import into Google Calendar, Apple Calendar or Outlook. Events are all-day (no times are stored), carry the role, interviewer and prep notes, have optional reminder alarms, and use fixed IDs so re-importing updates them instead of duplicating them in most calendar apps. Past events and overdue follow-ups are not exported.

**Reminders and interviews**
- Follow-up date per job with overdue / due-today badges, a nudge for jobs applied to 7+ days ago, and a *Needs attention* strip with **Snooze 3d**.
- Interview rounds with dates, interviewers and prep notes; the next round shows on the card.

**Insights**
- Response, interview and offer rates, a funnel, and a resume ranking.
- Timing: days to first response, posting → applying, interview → offer, and stale applications (14+ days idle).
- Every number says how many jobs it is based on. Definitions are shown on the page.

**Status timeline**
- Each card records its moves and shows how long it spent in each stage.

**AI tools** (bring your own [Groq](https://console.groq.com/keys) key)
- **JD match:** score, matched and missing requirements, suggestions. Each quoted piece of evidence is checked against your resume and flagged ✓ / ≈ / ⚠ so invented quotes are visible.
- **Best resume:** ranks all your resumes against a job and sets "Resume used" in one click.
- **Interview questions:** 10 tailored questions with why they are asked and a talking point from your resume.
- **Recruiter messages:** outreach, referral request, follow-up, thank-you; three tones; unknown names stay as `[placeholders]`.

## Privacy

- All data (jobs, resumes) lives in your browser's IndexedDB. There is no backend and no account.
- Your Groq key is stored in this browser's `localStorage` and sent only to `api.groq.com`.
- When you run an AI tool, the job description and the selected resume text are sent to Groq. Nothing is sent otherwise. Without a key the AI tools are simply off and everything else works offline.

## Run locally

```bash
npm install
npm run dev      # http://localhost:5176
npm run build    # production build in dist/
```

Requires Node 18+. Stack: React 18, Vite, Tailwind CSS 4, `idb` (IndexedDB), `@dnd-kit/core`.

## How the numbers are counted

- **Applied** = any job that has moved past Wishlist. **Response** = reached Interview, Offer or Rejected (your own follow-ups do not count). **Interviewed** = reached Interview or Offer, or has an interview round logged.
- A job counts at a stage if it was ever there (status history is recorded from the moment a card is created or moved; older cards use their current column).
- Timing metrics use only jobs that have the dates they need. A response dated before the application date is ignored.

## Project structure

```
src/
  App.jsx            shell, header, board, filters, backup, demo data
  Dashboard.jsx / attention.js / Icons.jsx    command-center home view
  Calendar.jsx / calendar.js                  month view and .ics generation
  JobModal.jsx       add/edit form (sections, rounds, tags, timeline)
  JobCard.jsx / Column.jsx
  Insights.jsx / insights.js    funnel + timing maths
  AiPanel.jsx / AiSetupModal.jsx / ai.js / aiSettings.js   AI tools
  db.js              IndexedDB (jobs, resumes)
  demo.js            fictional sample jobs and resumes
```

## Testing

Checked with automated end-to-end tests in real Chrome (over 300 checks across the dashboard, sidebar, calendar, board, reminders, insights maths, timeline, filters, typing in every field, backup/restore, database upgrade, and the AI tools). The AI error handling and request shapes were tested with mocked Groq responses; the four AI tools were also run against the live Groq API and the output reviewed by hand.

## Known limitations

- Data is per browser: clearing site data deletes it, so use Export for backups.
- Resume input is pasted text or `.txt`/`.md`; PDF and Word are not parsed.
- AI output is an estimate from the text you provide and varies a little between runs; review it before acting on it.
- Reminders show only while the app is open (no notifications or email).
- Tested in Chrome only; touch drag-and-drop on tablets has not been tested on a real device. The layout adapts down to phone width, but the board is best on a laptop or tablet.
