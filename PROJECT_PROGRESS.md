# GapWise — Development Progress & Handoff

> **Last updated:** 25 December 2026  
> **Branch:** `feature/real-user-ai-roadmap`  
> **Last verified commit:** `6ee703f` — Prepare GapWise for production deployment  
> **Status:** Deployment preparation committed and pushed; public deployment is not yet confirmed.

This is the milestone log and current task board. For architecture and detailed design rationale, see [PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md).

---

## 1. Current snapshot

GapWise has evolved from a deterministic resume/JD analysis prototype into a full-stack application with:

- React/Vite frontend.
- Node.js/Express backend.
- Resume upload and analysis workflow.
- User registration, login, cookie sessions, and logout.
- SQLite persistence and versioned migrations.
- Saved analysis reports, history/progress, and report comparison.
- Optional, consent-gated AI roadmap suggestions.
- Backend automated tests and production frontend build.

The immediate goal is to deploy the current working branch safely, not to add unrelated features.

---

## 2. Verified quality gates

Reported by the developer on 25 December 2026:

| Check | Result |
|---|---|
| Backend Node test suite | **194 passed, 0 failed, 0 skipped** |
| Frontend `npm run build` | **Successful** |
| Frontend bundler warning | One JS chunk exceeded 500 kB; build still succeeded |
| AI-focused tests | Passed |
| New AI roadmap API integration test | Added and included in deployment commit |
| Git branch | `feature/real-user-ai-roadmap` |
| Last commit | `6ee703f` |
| Remote sync | Branch reported up to date with origin |
| Working tree | Clean after commit/push |

These are historical verification results. Re-run the commands after future changes; do not assume they still pass.

### Backend test command (PowerShell, from repository root)

```powershell
$tests = (Get-ChildItem .\backend\tests -Filter *.test.js).FullName
node --test $tests
```

Do **not** use `npm test` in `backend/` at this point: its package script is a placeholder that exits with an error.

### Frontend build

```powershell
npm ci --prefix frontend
npm run build --prefix frontend
```

---

## 3. Completed milestones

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
- [x] SQLite persistence.
- [x] Versioned database migrations.
- [x] Saved reports and user-scoped report operations.
- [x] Progress/history and report comparison functionality.
- [x] Optional AI roadmap UI and API integration.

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

### Deployment preparation
- [x] Express serves the production frontend build.
- [x] API uses same-origin `/api` by default.
- [x] Vite retains a localhost proxy for local development.
- [x] Server listens on host-provided `PORT`.
- [x] SQLite path can be configured with `GAPWISE_DB_PATH`.
- [x] Health endpoint available at `GET /api/health`.
- [x] Deployment-related changes committed and pushed to the feature branch.

---

## 4. Important implementation decisions

- Keep the deterministic analysis pipeline authoritative.
- Related skills must not automatically satisfy a job requirement.
- Preserve evidence and explain why a skill is considered demonstrated, partial, or missing.
- ESCO is a reference taxonomy, not a complete modern software-job checklist.
- AI is optional and must not change deterministic scores, skill names, priorities, or evidence status.
- AI requests require explicit consent and authenticated access.
- User-specific reports must be protected by server-side ownership checks.
- SQLite deployment requires a persistent disk and a single-instance operating model.
- Same-origin frontend/API deployment is preferred to reduce cookie/CORS complexity.
- Tests are permanent repository assets; do not delete them to make deployment smaller.

See [PROJECT_CONTEXT.md](./PROJECT_CONTEXT.md) for details and limitations.

---

## 5. Current deployment plan — not yet completed

Target: one Render web service serving both the React build and Express API.

### Proposed service configuration

**Root directory:** repository root (leave blank).

**Build command:**

```bash
npm ci --prefix frontend && npm run build --prefix frontend && npm ci --prefix backend
```

**Start command:**

```bash
node backend/server.js
```

**Health-check path:**

```text
/api/health
```

### Planned environment configuration

| Variable | Planned value / purpose |
|---|---|
| `NODE_VERSION` | Pin compatible Node 22 runtime |
| `NODE_ENV` | `production` |
| `GAPWISE_DB_PATH` | `/var/data/gapwise.db` when disk is mounted at `/var/data` |
| `GAPWISE_ALLOWED_ORIGINS` | Exact HTTPS service origin |
| `AI_ROADMAP_ENABLED` | `false` for initial deployment |
| `GEMINI_API_KEY` | Only configure after AI provider/model/privacy review |
| `GEMINI_MODEL` | Only configure after verifying current provider support |

Do not set `PORT`; the platform injects it. Do not commit secrets or put server API keys in frontend `VITE_*` variables.

### Deployment checklist

- [ ] Create Render Web Service connected to `feature/real-user-ai-roadmap`.
- [ ] Configure build and start commands.
- [ ] Attach a persistent disk and set `GAPWISE_DB_PATH`.
- [ ] Set exact deployed origin in `GAPWISE_ALLOWED_ORIGINS`.
- [ ] Keep optional AI disabled for initial launch.
- [ ] Confirm successful build and startup.
- [ ] Test `/api/health`.
- [ ] Test registration, login, `/api/auth/me`, and logout.
- [ ] Test synthetic PDF upload and analysis.
- [ ] Test report save/list/detail/compare/delete.
- [ ] Verify another user cannot access the first user's reports.
- [ ] Restart/redeploy and confirm SQLite data persists.
- [ ] Inspect browser console, network requests, and service logs.
- [ ] Confirm privacy notice and user-facing limitations before public announcement.
- [ ] Announce publicly only after the acceptance checks pass.

---

## 6. Current known limitations / decisions still open

- Public deployment has not been verified.
- Persistent disk and hosting configuration have not yet been created/validated.
- SQLite is intended for a single service instance; do not horizontally scale this setup.
- AI is not approved for real-user data until model availability and current provider data-handling terms are reviewed.
- The current AI model identifier in source is `gemini-3.5-flash-lite`; verify it against current official Google documentation before enabling.
- Redaction reduces selected personal identifiers but does not guarantee anonymization.
- The AI request limiter is in-memory and resets on restart.
- Resume parsing is intended for text-based PDFs; scanned PDFs may require OCR.
- Matching and scoring need a labeled evaluation benchmark before their quality can be described as validated.
- The frontend bundle-size warning is non-blocking; optimize only if performance measurement justifies it.

---

## 7. Next actions — prioritized

### P0 — Complete deployment safely
1. Create the Render service using the configuration above.
2. Attach persistent storage before accepting real accounts/reports.
3. Set environment variables and exact allowed origin.
4. Run the complete deployment acceptance checklist.
5. Keep AI disabled until its model and privacy review is complete.

### P1 — Production reliability
1. Add a repeatable backup/restore procedure for SQLite.
2. Add privacy-safe logging and basic monitoring.
3. Add CI to run backend tests and frontend build on pushes/PRs.
4. Test account/report deletion and data lifecycle expectations.
5. Review security headers, cookie behaviour, upload handling, and dependency updates.

### P2 — Validate analysis quality
1. Build a labeled synthetic evaluation dataset.
2. Measure extraction and requirement-classification precision/recall/F1.
3. Measure skill-matching false positives and false negatives.
4. Calibrate coverage weights and thresholds from evidence.
5. Compare rule-based matching with semantic/embedding alternatives.

### P3 — Improve AI personalization
1. Verify supported Gemini model and provider terms.
2. Review consent wording and data minimization.
3. Test prompt-injection resistance and output validation.
4. Evaluate recommendation usefulness and grounding.
5. Keep deterministic results authoritative.

### P4 — Longer-term product improvements
- Better taxonomy/alias coverage.
- Evidence provenance and user corrections.
- More personalized learning constraints and goals.
- Improved roadmap evaluation.
- Accessibility and mobile UX review.
- Performance improvements driven by measurements.

---

## 8. Interview preparation — topics to master

Use the implementation and tests to prepare explanations for:

1. **Architecture:** React/Vite, Express, same-origin API, build vs runtime.
2. **Authentication:** scrypt, random session token, hash-at-rest, HttpOnly cookie, session expiry/revocation.
3. **Web security:** CORS vs trusted-origin validation, CSRF protections, request-size limits, rate limiting.
4. **Database:** SQLite, foreign keys, WAL, migrations, transactions, report ownership.
5. **Analysis logic:** skill normalization, exact/partial/missing evidence, requirement classification, roadmap prioritization.
6. **AI safety:** explicit consent, minimization/redaction, prompt injection, structured output validation, deterministic authority.
7. **Testing:** Node test runner, temporary test databases, integration tests, regression testing.
8. **Deployment:** persistent disk, environment variables, health checks, single-instance SQLite trade-off.
9. **Product reasoning:** why coverage is not hiring probability; how to validate matching quality.

A strong interview answer should explain not only what was built, but **why a particular design was chosen, what trade-off it creates, how it is tested, and what would change at larger scale**.

---

## 9. Handoff protocol

When work resumes:

1. Check `git status` and current branch.
2. Read `PROJECT_CONTEXT.md` and this progress file.
3. Inspect current code and recent commits; never assume docs are perfectly current.
4. Pick the highest-priority incomplete task.
5. State the intended change and risk before editing.
6. Make a small change.
7. Run focused tests, then full tests/build where appropriate.
8. Update this file with verified results and the next action.
9. Commit with a specific message; do not commit secrets or generated runtime data.

**Current next task: deploy the committed feature branch to a persistent single-instance service and verify the full acceptance checklist.**
