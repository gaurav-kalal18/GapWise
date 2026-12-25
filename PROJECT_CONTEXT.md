# GapWise — Project Context & Engineering Guide

> **Academic project:** AI-Based Personalized Job Skill Gap Analyzer  
> **Product:** GapWise  
> **Repository:** https://github.com/gaurav-kalal18/GapWise  
> **Documentation baseline:** `feature/real-user-ai-roadmap`, commit `6ee703f` (25 December 2026)  
> **Current stage:** Feature-complete prototype undergoing production deployment preparation. Public deployment is **not yet confirmed**.

This document is the durable technical handoff for a developer, interviewer, or future LLM. It explains the product, its evolution, architecture, important decisions, current implementation, known limitations, and how to continue safely.

**Source-of-truth rule:** This document is a guide, not proof that every described behaviour is still present. When changing the project, inspect the current source, tests, migrations, and recent commits. If code and documentation disagree, verify the implementation and update this document.

---

## 1. Product vision

GapWise is a job-readiness and skill-gap analysis application. It helps a candidate understand how their resume evidence compares with the requirements of a target software role or a supplied job description.

The intended user journey is:

1. Create an account and sign in.
2. Upload a text-based PDF resume.
3. Extract candidate skills and supporting resume evidence.
4. Choose a supported role or provide a custom job description.
5. Parse job requirements and distinguish required from preferred qualifications.
6. Compare candidate evidence with job requirements.
7. Present demonstrated, partial, and missing skills with explanations.
8. Show an evidence-based coverage/readiness view and prioritized learning roadmap.
9. Save analyses as reports so the user can revisit and compare progress.
10. Optionally request AI-assisted roadmap suggestions, subject to explicit consent and server-side controls.

GapWise is **not** intended to claim that a resume proves a person's actual ability or predicts whether they will be hired. It evaluates the evidence available in the submitted resume against the supplied requirements. The displayed score is a product-defined coverage measure, not a hiring probability.

### Product principles

- **Evidence over assumptions:** a related technology is not automatically proof of a required skill.
- **Explainability:** users should be able to understand why a requirement is marked demonstrated, partial, or missing.
- **Deterministic core:** core extraction, matching, classification, and scoring should remain testable and predictable.
- **AI as an assistant, not the authority:** generative suggestions must not silently rewrite deterministic evidence, requirement status, or scores.
- **Privacy and least privilege:** authentication, ownership checks, consent, bounded input, and safe error responses matter as much as the UI.
- **Small, verifiable changes:** inspect first, change narrowly, run focused tests, then run the full suite.

---

## 2. How the project evolved

The project began as a deterministic resume/JD intelligence pipeline. The early engineering work established the foundations:

- Resume text extraction and candidate-skill evidence.
- ESCO as a canonical occupational/skill vocabulary.
- A GapWise role catalogue and technology aliases for modern software stacks.
- Job-description section and requirement classification.
- Skill normalization, matching, gap prioritization, dependency-aware roadmaps, and readiness/coverage calculations.

The project then grew into a full-stack application: React UI, Express APIs, user accounts and cookie sessions, SQLite persistence, saved analysis reports, report ownership, progress/history views, and an optional AI roadmap personalization route.

The old backend-only project notes are historical context, not the current product description. The current repository and tests take precedence.

---

## 3. Current technology stack

| Layer | Technology | Responsibility |
|---|---|---|
| Frontend | React 19, Vite 8, JavaScript | Application UI and client-side routing |
| HTTP client | Axios | Same-origin API requests and request-verification header |
| UI motion | Framer Motion | Interface transitions/animation |
| Backend | Node.js 22-compatible runtime, Express 5 | API, orchestration, auth, static frontend serving |
| Resume parsing | pdf-parse, Multer | PDF upload and text extraction |
| Persistence | SQLite via better-sqlite3 | Users, sessions, resume versions, reports |
| Database changes | SQL migrations + SQLite user_version | Versioned schema evolution |
| Taxonomy/data | ESCO-derived data and GapWise role/technology mappings | Canonical skills and occupation vocabulary |
| Optional AI | Google Gemini API (server-side) | Additional roadmap suggestions |
| Tests | Node.js built-in test runner | Unit, service, route, security, and integration regression coverage |

The project has separate `frontend/` and `backend/` package manifests and lockfiles. There is no root package manifest in the current repository layout.

### Current deployment direction

The planned simplest deployment is one Node/Express web service that serves the built React frontend and the API from the same origin. SQLite is retained on a persistent disk. This avoids a separate frontend/API origin and simplifies cookie handling.

This is a **deployment plan**, not a claim that production is live. The selected hosting configuration must provide persistent storage for SQLite. An ephemeral filesystem is not suitable for durable user accounts and saved reports.

---

## 4. Repository map

The following is a conceptual map. Always inspect the repository for the exact current file list.

```text
GapWise/
├── backend/
│   ├── server.js                 # startup, migrations, HTTP listener
│   ├── package.json
│   ├── package-lock.json
│   ├── src/
│   │   ├── app.js                # Express middleware, API routers, static UI
│   │   ├── routes/               # auth, profile, resume, job, analysis,
│   │   │                         # role, AI roadmap, reports, health
│   │   ├── controllers/          # request handlers
│   │   ├── services/             # domain logic and persistence services
│   │   ├── middleware/           # auth, origin checks, rate limits, cookies
│   │   └── db/
│   │       ├── connection.js     # SQLite connection and path configuration
│   │       ├── migrate.js        # ordered, versioned migrations
│   │       └── migrations/       # SQL schema changes
│   ├── tests/                    # automated regression/integration tests
│   └── data/                     # taxonomy and role data, if present
├── frontend/
│   ├── package.json
│   ├── package-lock.json
│   ├── vite.config.js             # local /api proxy
│   └── src/
│       ├── pages/
│       ├── components/
│       ├── context/
│       └── services/api.js        # Axios API client
├── PROJECT_CONTEXT.md
├── PROJECT_PROGRESS.md
├── README.md
└── .gitignore
```

Do not assume a directory shown in an old tree still exists or is used. In particular, an earlier `ai-service/` directory was empty during deployment inspection; no separate Python service was identified as a runtime dependency in the current Node deployment path.

---

## 5. Runtime architecture and request flow

### Application startup

- `backend/server.js` imports the Express app.
- It runs `migrateDatabase()` before accepting traffic.
- It listens on `process.env.PORT` (with a local fallback of 5000).
- A migration/startup failure prevents the service from starting successfully.

### Express application

`backend/src/app.js` registers the API routers, a JSON response for unknown `/api` routes, serves the built frontend from `frontend/dist`, and uses an Express 5 React Router fallback. It also applies request-size limits and a final error handler.

The health endpoint is `GET /api/health`. It is intended for hosting-platform health checks.

### Frontend-to-backend communication

The Axios client defaults to:

```js
baseURL: import.meta.env.VITE_API_BASE_URL || "/api",
withCredentials: true
```

The Vite development server proxies `/api` to `http://localhost:5000`. In the single-origin production design, the relative `/api` path is handled by the same Express service. Do not hardcode a production hostname into the frontend.

The client attaches `X-GapWise-Request: 1` to state-changing requests. The backend uses this marker as one part of its cookie-mutation/origin protection.

---

## 6. Core analysis domain

The initial intelligence pipeline was designed around the following stages:

```text
Resume PDF
   ↓
Text extraction and section/evidence parsing
   ↓
Candidate profile and skill evidence
                              Job description / selected role
                                          ↓
                              Section and requirement parsing
                                          ↓
                              Skill normalization / taxonomy
                                          ↓
                              Candidate-to-requirement matching
                                          ↓
                              Demonstrated / partial / missing
                                          ↓
                              Gap prioritization and coverage
                                          ↓
                              Learning roadmap
```

The deterministic analysis is the basis for user-visible evidence and scores. Do not replace it with unconstrained LLM output.

### Taxonomy and matching decisions

- ESCO was selected as the canonical external skills/occupations vocabulary.
- ESCO is a normalization/reference layer, not a complete modern software-engineering job checklist.
- GapWise technology aliases complement taxonomy coverage for modern tools and frameworks.
- O*NET was deliberately not added during the initial implementation; do not add another taxonomy without a concrete gap and evaluation plan.
- Exact evidence, partial/related evidence, and missing evidence must remain distinguishable.
- A related skill must not automatically satisfy a requirement. For example, PostgreSQL experience may support SQL evidence, but it should not silently count as full proof of every SQL requirement. JavaScript experience is not proof of React experience.
- Any numerical match weights, readiness thresholds, or estimated learning durations are model choices. They require explanation and, ideally, calibration against labeled examples before being presented as objective facts.

The original prototype included a weighted coverage/readiness calculation and dependency-aware roadmap ordering. Treat exact example values and old formulas in historic notes as historical unless the current scoring service and tests confirm them.

---

## 7. Accounts, sessions, and security

The current backend includes account registration, login, session verification, and logout.

### Session design

- Passwords are hashed with Node's scrypt implementation.
- Session tokens are generated from cryptographically random bytes.
- The database stores a hash of the session token rather than the raw token.
- The browser receives an HttpOnly cookie named `gapwise_session`.
- Cookie configuration uses `SameSite=Lax`, a restricted `/api` path, and `Secure` in production.
- Session expiry is enforced by the service layer; the current implementation uses a seven-day session duration.
- `GET /api/auth/me` checks the session and returns the signed-in user.
- Logout revokes the server-side session and clears the cookie.

### Request protections

The application includes trusted-origin checks and a custom request marker for cookie-authenticated mutations. Registration/login also use rate-limiting middleware. The exact trusted origins are configured through `GAPWISE_ALLOWED_ORIGINS`.

For production, configure the exact deployed origin, including scheme, without a trailing path. Do not use a wildcard origin with credentialed cookies.

### Ownership and privacy

Saved reports and user-specific resources must be scoped to the authenticated user. The report/resume ownership migration and integration tests are especially important: never trust a client-supplied user ID or report ownership claim.

Other protections present in the current implementation include bounded JSON bodies, upload limits, safe API error responses, and no-store headers on sensitive authentication/AI responses.

This is a prototype security posture, not a claim of a completed independent security audit. Re-test auth, ownership, cookie behaviour, origin checks, upload limits, and error paths after deployment and after security-sensitive changes.

---

## 8. SQLite persistence and migrations

SQLite is accessed through `better-sqlite3`.

The connection layer:

- Supports an explicit `GAPWISE_DB_PATH`.
- Creates the containing directory when needed.
- Enables foreign keys.
- Uses WAL journal mode and a busy timeout.
- Reuses a process-level connection.

The migration runner uses SQLite `user_version`, applies migrations transactionally, rejects a database version newer than the code supports, and verifies required tables. The inspected migration list includes:

1. `001_initial_schema.sql`
2. `002_enforce_report_resume_ownership.sql`

The required schema includes `users`, `sessions`, `resume_versions`, and `analysis_reports`.

### Operational implications

- Set `GAPWISE_DB_PATH` to a file under the host's persistent disk mount.
- Keep the service to one instance when using a single SQLite file on a platform disk that cannot be shared safely across instances.
- Back up the database before risky schema/data operations.
- Never delete or reset a production database to fix a migration issue.
- Test persistence across service restarts and redeploys.
- SQLite is appropriate for this single-instance prototype; it is not the intended solution for horizontally scaled multi-instance production.

---

## 9. Saved reports and progress

Authenticated users can save analysis reports and access their own report history. The report routes include operations to create, list, retrieve, delete, and compare reports, plus a progress endpoint.

Important invariants:

- A user can only read, compare, or delete their own reports.
- The report/resume relationship must respect ownership.
- Route ordering matters: `/reports/compare` is registered before `/reports/:id` so the literal word `compare` is not interpreted as a report ID.
- Historical reports should preserve the analysis snapshot needed to understand what the user saw at the time.

When extending reports, inspect the controller, service, schema, and ownership tests together.

---

## 10. Optional AI roadmap personalization

The optional AI route is `POST /api/ai/roadmap`.

Current controls observed in source:

- AI is disabled unless `AI_ROADMAP_ENABLED === "true"`.
- The route requires trusted origin, mutation marker, and an authenticated session.
- Explicit consent is required in the request body (`aiDataConsent: true`).
- The route enforces a request-size limit.
- The current in-memory limiter allows three requests per user/IP per hour.
- Responses are marked no-store.
- The service recalculates the analysis on the server; client-provided scores, gaps, and roadmap values are not treated as authoritative.
- Resume-derived context is minimized and selected identifiers such as email, URLs, and phone-like strings are redacted.
- User-provided resume/project content is treated as untrusted input in the model prompt.
- The AI output is schema/shape validated and cannot change skill names, priorities, evidence status, or deterministic scores.
- The original deterministic roadmap remains available if AI personalization is disabled or unavailable.

### Important limitations

- Redaction is not anonymization. Names, institution names, project details, or other identifying free text may remain.
- The rate limiter is in memory; it resets on process restart and is not shared between instances.
- The model identifier currently present in source is `gemini-3.5-flash-lite`. Verify model availability, API behaviour, and Google's current data-handling terms before enabling AI for real users.
- Do not promise that submitted data is not retained or used for training unless current official provider terms support that exact claim.
- Keep `AI_ROADMAP_ENABLED=false` for the initial public deployment until model availability, provider terms, consent copy, and privacy disclosures have been reviewed.
- Use synthetic profiles for AI testing until the data-handling decision is explicit.

AI is an optional explanation/planning layer, not the source of truth for candidate skills or readiness.

---

## 11. Tests and quality gates

Tests are permanent project assets and must remain in version control.

The backend uses Node's built-in test runner. Do not use the placeholder `npm test` script in `backend/package.json`; it currently exits with “no test specified”.

### Verified baseline before deployment preparation

On 25 December 2026, the developer reported:

- Backend test suite: **194 passed, 0 failed, 0 skipped**.
- Frontend production build: successful.
- Vite reported a bundle chunk above 500 kB; this was a warning, not a build failure.
- AI-focused tests passed.
- A new AI roadmap API integration test was added and included in the deployment-preparation commit.

Run backend tests from the repository root in PowerShell:

```powershell
$tests = (Get-ChildItem .\backend\tests -Filter *.test.js).FullName
node --test $tests
```

Run frontend build:

```powershell
npm ci --prefix frontend
npm run build --prefix frontend
```

Install backend dependencies:

```powershell
npm ci --prefix backend
```

Re-run tests after changes. Update the verified counts/date in `PROJECT_PROGRESS.md` only after actually running the suite.

### What tests should protect

- Resume parsing and validation.
- Requirement extraction/classification and skill matching.
- Evidence status, scoring, and roadmap ordering.
- Auth registration/login/session expiry/logout.
- Cookie/origin/mutation protections.
- Rate limits and request-size limits.
- Report ownership and cross-user access rejection.
- Persistence and migration behaviour.
- AI consent, disabled state, output validation, and safe failures.
- Frontend production build.

Use synthetic data in fixtures. Never commit real resumes, passwords, API keys, cookies, or production database files.

---

## 12. Local development

Prerequisites: Node.js 22-compatible runtime and npm. The deployment plan pins Node 22 to reduce runtime drift.

### Backend

From the repository root:

```powershell
cd backend
npm ci
node server.js
```

The server uses `PORT` if supplied, otherwise local port 5000. If local environment variables are required, use a local ignored `.env` file and load it deliberately; never commit it.

### Frontend

In a second terminal:

```powershell
cd frontend
npm ci
npm run dev
```

Open `http://localhost:5173`. Vite proxies `/api` requests to the backend on port 5000.

### Health check

```text
GET http://localhost:5000/api/health
```

---

## 13. Deployment plan and environment configuration

The current plan is a single Render web service, connected to the GitHub feature branch, building the React app and running Express from the repository root.

Proposed build command:

```bash
npm ci --prefix frontend && npm run build --prefix frontend && npm ci --prefix backend
```

Proposed start command:

```bash
node backend/server.js
```

Health-check path:

```text
/api/health
```

Expected production configuration (set through the host dashboard, not committed):

| Variable | Purpose |
|---|---|
| `NODE_VERSION` | Pin a compatible Node 22 runtime |
| `NODE_ENV` | `production` |
| `GAPWISE_DB_PATH` | SQLite file under persistent mount, e.g. `/var/data/gapwise.db` |
| `GAPWISE_ALLOWED_ORIGINS` | Exact deployed HTTPS origin |
| `AI_ROADMAP_ENABLED` | Keep `false initially |
| `GEMINI_API_KEY` | Only add if AI is reviewed and intentionally enabled |
| `GEMINI_MODEL` | Only set to a currently verified supported model |

Do not set `PORT`; the hosting platform supplies it. Do not set `VITE_API_BASE_URL` for same-origin production unless there is a deliberate reason. Never put server secrets in `VITE_*` variables because Vite embeds them in client assets.

### Deployment acceptance checks

After deployment:

1. Confirm `/api/health` returns success.
2. Load the frontend and inspect browser console/network errors.
3. Register a synthetic test account.
4. Verify login, `/api/auth/me`, and logout.
5. Upload a synthetic text-based PDF within the size limit.
6. Run an analysis and save a report.
7. Verify report list/detail/compare and cross-user ownership rejection.
8. Restart/redeploy and confirm users/reports still exist.
9. Verify AI is disabled unless explicitly approved.
10. Review logs for secrets or personal data; never log tokens or resume contents.

Do not announce production availability until these checks pass.

---

## 14. Known limitations and risks

- Resume parsing depends on extractable PDF text; scanned/image-only PDFs may not work without OCR.
- Skill extraction and requirement classification can miss context or produce false positives/negatives.
- ESCO does not cover every current technology or job-specific requirement.
- A resume is incomplete evidence of ability; the app cannot verify real skill proficiency.
- Readiness/coverage scores are model-dependent and must not be presented as hiring probabilities.
- Learning duration estimates and roadmap ordering need evaluation with real learning outcomes or expert-labeled data.
- SQLite requires persistent storage and a single-instance deployment arrangement.
- AI redaction is partial, not guaranteed anonymization.
- AI provider model availability and data handling must be rechecked before enabling the feature.
- No public production deployment is confirmed as of the documentation baseline.

---

## 15. Future engineering roadmap

Prioritize correctness and operational reliability before adding more AI.

### A. Finish deployment safely
- Deploy the current branch to a persistent single-instance service.
- Validate authentication, uploads, analysis, reports, and restart persistence.
- Add backups, monitoring, and a clear privacy notice.
- Test production cookie/origin behaviour.

### B. Improve product reliability
- Build a labeled resume/JD evaluation dataset using synthetic or consented data.
- Measure extraction and matching precision, recall, and F1.
- Evaluate false-positive and false-negative skill matches.
- Calibrate score weights and thresholds rather than choosing them arbitrarily.
- Add regression tests for every discovered failure mode.

### C. Improve analysis quality
- Improve alias coverage and taxonomy mapping.
- Evaluate semantic matching against exact/rule-based baselines.
- Add embeddings only if benchmark results show measurable gains.
- Keep evidence provenance visible and preserve explanations.

### D. Improve personalization
- Evaluate AI recommendations for factual grounding, usefulness, safety, and consistency.
- Improve privacy minimization and provider data-handling review.
- Add structured user goals and available learning time only with clear consent and product value.
- Keep AI output constrained to suggestions; deterministic analysis remains authoritative.

### E. Production maturity
- Add automated CI for tests and frontend build.
- Add structured, privacy-safe logs and monitoring.
- Add database backup/restore procedures.
- Review accessibility, mobile responsiveness, and performance.
- Document incident recovery and data deletion/export expectations.

---

## 16. Placement and interview preparation guide

The project is useful interview material because it contains real engineering trade-offs, not just a UI demo. Be ready to explain the following with code-level evidence.

| Interview area | What to be able to explain |
|---|---|
| Full-stack architecture | Why React/Vite is separated from Express and how same-origin production serving works |
| API design | Route/controller/service responsibilities, validation, status codes, error handling |
| Authentication | scrypt password hashing, random session token, hash-at-rest, HttpOnly cookie, expiry and revocation |
| Web security | CSRF/trusted-origin protections, CORS vs origin validation, request-size limits, rate limiting |
| Database | SQLite choice, schema, foreign keys, WAL, migrations, transactions, report ownership |
| Algorithms/domain logic | Skill normalization, exact vs partial matching, evidence status, gap prioritization |
| AI integration | Why AI is optional, consent, prompt injection as untrusted input, output schema validation, deterministic authority |
| Testing | Unit vs integration tests, isolated temporary databases, regression coverage, test runner |
| Deployment | Build vs start command, environment variables, persistent disk, health checks, single-instance SQLite trade-off |
| Product thinking | Why a score is evidence coverage rather than hiring probability; how to measure usefulness |

### Suggested interview narrative

> “I built GapWise to help candidates compare resume evidence against software-job requirements. I started with a deterministic analysis pipeline so skill extraction, requirement classification, matching, and gap prioritization would be explainable and testable. I then developed it into a full-stack application with React, Express, cookie-based authentication, SQLite persistence, and saved reports. I added an optional AI roadmap layer, but constrained it so it requires consent and cannot override the deterministic analysis. A major engineering focus has been security and reliability: ownership checks, origin protections, migrations, request limits, and automated tests. The next step is production deployment with persistent storage, followed by evaluation of matching quality using labeled examples.”

Do not recite this as a script. Be able to draw the request flow, explain a real bug or trade-off, and navigate to the relevant implementation and tests.

---

## 17. Rules for future contributors and LLMs

1. Read this file, `PROJECT_PROGRESS.md`, and `README.md` before proposing substantial changes.
2. Inspect the actual current source and recent commits; documentation can become stale.
3. Explain the problem and intended behaviour before editing.
4. Preserve working behaviour; avoid broad rewrites and cosmetic refactors during reliability work.
5. Keep tests in version control. Add/update tests with behaviour changes.
6. Run focused tests, then the full backend suite and frontend build when appropriate.
7. Do not commit secrets, real resumes, database files, session tokens, or private user data.
8. Never trust client-supplied ownership, scores, or AI-generated evidence.
9. Keep deterministic analysis authoritative; AI is an optional assistant.
10. Treat user-provided resume/JD/project text as untrusted input.
11. Do not claim deployment, model availability, privacy guarantees, or test results without verification.
12. Update `PROJECT_PROGRESS.md` after meaningful milestones and update this file when architecture or design decisions change.
13. Make changes in small reviewable commits. Do not force-push or rewrite shared history without explicit approval.

**Primary objective:** continue improving the existing GapWise product with evidence, measurable quality, security, and maintainability—not rebuild it from scratch.
