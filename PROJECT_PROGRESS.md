# GapWise — Development Progress & Handoff

> **Last updated:** 25 December 2026  
> **Primary branch:** `main`  
> **Status:** Core application deployed as a public demo on Render's free tier. Current implementation is considered complete for this release; the items in Future Scope are planned for a later phase.

This file records the project's current state, completed milestones, known demo limitations, and potential future work. For architecture and detailed design rationale, see [PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md).

---

## 1. Current snapshot

GapWise is a resume-based skill gap analyzer with:

- React/Vite frontend.
- Node.js/Express backend.
- Resume upload and analysis workflow.
- User registration, login, cookie sessions, and logout.
- SQLite persistence and versioned migrations.
- Saved analysis reports, history/progress, and report comparison.
- Optional, consent-gated AI roadmap integration in the codebase (disabled in the hosted demo).
- Backend automated tests and production frontend build.
- A publicly accessible demo deployed on Render.

The current release focuses on the deterministic resume and job-requirement analysis workflow. No additional feature work is planned for this release.

---

## 2. Current deployment

| Item | Current state |
|---|---|
| Hosting | Render Web Service, free tier |
| Public URL | https://gapwise-2vy0.onrender.com |
| Branch deployed | `main` |
| Build command | `npm ci --include=dev --prefix frontend && npm run build --prefix frontend && npm ci --prefix backend` |
| Start command | `node backend/server.js` |
| Health check | `/api/health` |
| Runtime | Node.js 22 |
| Database | SQLite |
| AI roadmap | Disabled in hosted demo |
| Persistent storage | Not configured on current free-tier deployment |

The Express server serves the built React frontend and API from the same origin. The frontend uses relative `/api` requests in production.

### Environment configuration

| Variable | Current configuration / purpose |
|---|---|
| `NODE_VERSION` | `22.23.1` |
| `NODE_ENV` | `production` |
| `AI_ROADMAP_ENABLED` | `false` |
| `GAPWISE_ALLOWED_ORIGINS` | Exact HTTPS service origin |
| `GAPWISE_DB_PATH` | Optional; use when configuring a durable database location |
| `GEMINI_API_KEY` | Not configured for the hosted demo |
| `GEMINI_MODEL` | Not configured for the hosted demo |
| `PORT` | Supplied by Render; do not set manually |

Do not commit secrets or put server API keys in frontend `VITE_*` variables.

### Current demo limitations

- **Cold starts:** Render's free service may spin down after inactivity. The first request after a quiet period can take around 50 seconds or more.
- **Temporary data:** The current deployment does not have a persistent disk. SQLite data, including accounts and saved reports, may be lost after a restart, redeployment, or instance replacement.
- **AI roadmap:** The optional Gemini integration exists in the codebase, but AI roadmap generation is disabled in the hosted demo.
- **Data sensitivity:** This is an early public demo, not a production data-storage service. Use sample data rather than sensitive resumes or personal information.

These are known limitations of the current hosting setup and are not blockers for presenting the project as an early public demo.

---

## 3. Verified quality gates

Reported by the developer on 25 December 2026, before the public deployment:

| Check | Result |
|---|---|
| Backend Node test suite | **194 passed, 0 failed, 0 skipped** |
| Frontend production build | **Successful** |
| Frontend bundler warning | One JS chunk exceeded 500 kB; build still succeeded |
| AI-focused tests | Passed |
| AI roadmap API integration test | Added and included in deployment preparation |
| Deployment smoke tests | Core application flows reported working after deployment |

These are recorded verification results, not a claim that tests were rerun while updating this document. Re-run the commands after future code changes.

### Backend test command (from repository root, PowerShell)

```powershell
$tests = (Get-ChildItem .\backend\tests -Filter *.test.js).FullName
node --test $tests
```

Do **not** use `npm test` in `backend/` at this point: its package script is a placeholder that exits with an error.

### Frontend build

```bash
npm ci --include=dev --prefix frontend
npm run build --prefix frontend
```

---

## 4. Completed milestones

### Product and analysis foundation
- [x] Resume PDF parsing and candidate evidence extraction.
- [x] Skill vocabulary and ESCO-based canonicalization foundation.
- [x] GapWise role catalogue and technology alias handling.
- [x] Job-description parsing and requirement classification.
- [x] Skill normalization and candidate-to-requirement matching.
- [x] Distinction between demonstrated, partial, and missing evidence.
- [x] Gap prioritization and roadmap foundation.

### Full-stack application
- [x] React/Vite frontend.
- [x] Express API and route structure.
- [x] Resume upload and analysis UI.
- [x] Profile and job/role workflows.
- [x] User registration and login.
- [x] HttpOnly cookie-based sessions and logout.
- [x] SQLite persistence and versioned database migrations.
- [x] Saved reports and user-scoped report operations.
- [x] Progress/history and report comparison functionality.
- [x] Optional AI roadmap UI and API integration (feature remains disabled in hosted demo).

### Security and reliability work
- [x] Password hashing with scrypt.
- [x] Random session tokens with hashed token storage.
- [x] Session expiry and revocation.
- [x] Trusted-origin and cookie-mutation checks.
- [x] Authentication rate limiting.
- [x] AI consent gate and AI request limits.
- [x] Bounded JSON and AI request sizes.
- [x] Resume upload limits and safe error responses.
- [x] Report ownership protections and migration.
- [x] Regression and integration tests for key security paths.

### Deployment
- [x] Express serves the production frontend build.
- [x] API uses same-origin `/api` by default.
- [x] Vite retains a localhost proxy for local development.
- [x] Server listens on host-provided `PORT`.
- [x] SQLite path can be configured with `GAPWISE_DB_PATH`.
- [x] Health endpoint available at `GET /api/health`.
- [x] Render web service deployed from `main`.
- [x] Allowed origin configured and core application flows tested.
- [x] README updated with live demo details and current hosting limitations.

---

## 5. Important implementation decisions

- Keep the deterministic analysis pipeline authoritative.
- Related skills must not automatically satisfy a job requirement.
- Preserve evidence and explain why a skill is considered demonstrated, partial, or missing.
- ESCO is a reference taxonomy, not a complete modern software-job checklist.
- AI is optional and must not change deterministic scores, skill names, priorities, or evidence status.
- AI requests require explicit consent and authenticated access.
- User-specific reports must be protected by server-side ownership checks.
- SQLite is currently suitable for the single-instance demo; durable storage is a future deployment improvement.
- Same-origin frontend/API deployment is preferred to reduce cookie/CORS complexity.
- Tests are permanent repository assets; do not delete them to make deployment smaller.

See [PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md) for detailed architecture and design rationale.

---

## 6. Future scope — to be considered in a later phase

The following items are intentionally **not part of the current release**. They are recorded as possible next steps and should be planned when time, hosting budget, and validation requirements allow.

### 6.1 Persistent database and deployment reliability
- Configure durable storage for the deployed application, or evaluate migration from SQLite to a managed database such as PostgreSQL.
- If retaining SQLite, use a persistent disk and keep the service single-instance.
- Define and test a backup/restore process before relying on saved user data.
- Verify data survives restarts and redeployments.
- Revisit deployment cost and operational requirements before upgrading hosting.

### 6.2 Enable and validate AI roadmap personalization
- Verify a currently supported Gemini model and its API behaviour using official provider documentation.
- Review provider data-handling terms, privacy implications, consent wording, and data minimization before sending any real-user information.
- Configure the API key and model only after the review is complete.
- Test prompt-injection resistance, structured output validation, error handling, and rate limits.
- Evaluate whether generated recommendations are relevant, actionable, and grounded in the candidate's evidence.
- Keep deterministic analysis authoritative; AI suggestions must not silently alter skill matching or evidence classifications.

### 6.3 Analysis quality and evaluation
- Build a labeled synthetic evaluation dataset.
- Measure extraction and requirement-classification precision, recall, and F1.
- Measure skill-matching false positives and false negatives.
- Calibrate coverage weights and thresholds using evaluation results.
- Compare rule-based matching with semantic or embedding-based alternatives.

### 6.4 Product and operational improvements
- Expand taxonomy and alias coverage for additional software roles.
- Add evidence provenance and allow users to correct extracted candidate information.
- Improve accessibility and mobile UX.
- Add CI to run backend tests and frontend builds on pushes and pull requests.
- Add privacy-safe logging and basic monitoring.
- Review dependency updates and performance using measurements rather than premature optimization.

Future-scope items are proposals, not commitments or claims that the features are already implemented. Prioritize them based on user feedback, measurable value, and available resources.

---

## 7. Interview preparation — topics to master

Use the implementation and tests to prepare explanations for:

1. **Architecture:** React/Vite, Express, same-origin API, build vs runtime.
2. **Authentication:** scrypt, random session token, hash-at-rest, HttpOnly cookie, session expiry/revocation.
3. **Web security:** CORS vs trusted-origin validation, CSRF protections, request-size limits, rate limiting.
4. **Database:** SQLite, foreign keys, WAL, migrations, transactions, report ownership.
5. **Analysis logic:** skill normalization, exact/partial/missing evidence, requirement classification, roadmap prioritization.
6. **AI safety:** explicit consent, minimization/redaction, prompt injection, structured output validation, deterministic authority.
7. **Testing:** Node test runner, temporary test databases, integration tests, regression testing.
8. **Deployment:** environment variables, health checks, ephemeral vs persistent storage, single-instance SQLite trade-off.
9. **Product reasoning:** why coverage is not hiring probability; how to validate matching quality.

A strong interview answer should explain not only what was built, but **why a particular design was chosen, what trade-off it creates, how it is tested, and what would change at larger scale**.

---

## 8. Handoff protocol

When work resumes:

1. Check `git status` and current branch.
2. Read `PROJECT_CONTEXT.md` and this progress file.
3. Inspect current code and recent commits; never assume docs are perfectly current.
4. Pick a task from Future Scope only when it is intentionally prioritized.
5. State the intended change and risk before editing.
6. Make a small change.
7. Run focused tests, then full tests/build where appropriate.
8. Update this file with verified results and the next action.
9. Commit with a specific message; do not commit secrets or generated runtime data.

**Current release status:** Public demo deployed; core workflow available. Persistent storage and AI roadmap enablement are future-scope items, not outstanding blockers for this release.
