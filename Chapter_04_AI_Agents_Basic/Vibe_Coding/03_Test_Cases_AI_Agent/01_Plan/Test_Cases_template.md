# Test Cases — <JIRA-KEY>: <title>

> Status: **DRAFT — pending human review.** Not approved until a QA owner signs off.
> Replace all `[bracketed]` placeholders. Every test case must trace to an acceptance criterion, a gap, or a test scenario (TS-n) from the test plan. If a detail is unknown, write exactly: "Insufficient information to determine."

| Document field | Value |
|----------------|-------|
| Jira issue | [JIRA-KEY] |
| Linked test plan | [Test plan name / link] |
| Prepared by | [QA Engineer Name] |
| Date | [DD-MMM-YYYY] |
| Version | [1.0] |
| Status | [Draft / In Review / Approved] |

## 1. Scope & Coverage
- **Covered requirements / AC:** [AC-1, AC-2, …]
- **Test scenarios covered (from test plan):** [TS-1, TS-2, …]
- **Not covered (and why):** [Item – reason]

## 2. Preconditions & Test Data
- **Environment / build:** [Environment URL / Build version]
- **Test accounts / roles:** [Role – account or secure access location]
- **Test data:** [Datasets, files, or records required]
- **Global preconditions:** [Setup that applies to all cases]

## 3. Test Case Summary
| ID | Title | Priority | Type (pos/neg/boundary) | Automation (Yes / Partial / No) | Maps to (AC / gap / TS) |
|----|-------|----------|-------------------------|---------------------------------|-------------------------|
| TC-1 | [Short, action-oriented title] | P0 | [pos] | [Yes / Partial / No] | [AC-1 / TS-1] |
| TC-2 |  |  |  |  |  |

## 4. Detailed Test Cases

### TC-1 — [Title]
| Field | Details |
|-------|---------|
| Priority | [P0 / P1 / P2 / P3] |
| Type | [Positive / Negative / Boundary] |
| Maps to | [AC-1 / TS-1 / Gap #] |
| Preconditions | [State required before execution] |
| Test data | [Input values or dataset reference] |

| Step | Action | Expected result |
|------|--------|-----------------|
| 1 | [Action the tester performs] | [Observable, verifiable outcome] |
| 2 |  |  |

- **Postconditions / cleanup:** [State after execution; data to reset]
- **Source of expected result:** [Jira field / AC / document the expected result comes from]
- **Notes:** [Assumptions, open questions, or "Inference (low confidence)" items]

### TC-2 — [Title]
*(Copy the TC-1 block for each additional test case.)*

## 5. Traceability Matrix
| Requirement / AC / Gap | Test case IDs | Coverage status (Covered / Partial / Not covered) |
|------------------------|---------------|--------------------------------------------------|
| [AC-1] | [TC-1, TC-2] | [Covered] |

## 6. Execution Tracking
| ID | Status (Not run / Pass / Fail / Blocked) | Executed by | Date | Defect ID | Comments |
|----|------------------------------------------|-------------|------|-----------|----------|
| TC-1 | Not run |  |  |  |  |

## 7. Risks & Assumptions
- **Assumptions made:**
- **Risks / blocked cases:**

## 8. Revision History
| Version | Date | Author | Change summary |
|---------|------|--------|----------------|
| [1.0] | [Date] | [Name] | [Initial version] |


---
## HUMAN REVIEW GATE
- **I assumed:** …
- **I could not confirm:** …
- **Open questions blocking sign-off:** …
- **Approve, or edit, before I write automation scripts.**
