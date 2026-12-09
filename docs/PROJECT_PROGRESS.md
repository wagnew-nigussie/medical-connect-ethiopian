# Medical Connect Ethiopia — Project Progress

Last updated: 2026-12-09
Current phase: Phase 4.4 complete (committed). Ready for Phase 5 — Flutter.
Last verified task: npm test = 7/7 suites, 19/19 tests passed; Phase 4.4 admin batch committed at d01e6e9.
Exact next task: commit this file, then begin Phase 5 by inspecting mobile/lib.

## Project Overview

Medical Connect Ethiopia is a mobile healthcare appointment management system.
Patients discover verified facilities and doctors, request appointment slots,
and track status. Facility administrators and doctors approve or reject
requests. System administrators verify facilities and professionals.

Core workflow (the "spine"):

Register/Login -> Search Facility -> View Doctor -> View Availability Slots
-> Request Appointment (Pending, slot reserved)
-> Approve / Reject (reason required) OR auto-expire
-> Notify Patient -> Cancel / Reschedule -> Completed / No-Show -> Review

## Technology Stack

- Mobile: Flutter + Dart (Material Design 3, GetX — provisional)
- Backend: Node.js + Express.js + REST + JWT + RBAC
- Database: PostgreSQL 15+ via Knex migrations
- Notifications: Firebase Cloud Messaging (planned)
- API docs: Swagger/OpenAPI 3.0.3
- Testing: Jest + Supertest

## Architecture

Monorepo:

- docs/       PROJECT_PROGRESS.md, architecture.md, traceability-matrix.md,
              api/{openapi.yaml, contract.md},
              db/{erd.md, erd.png},
              decisions/{ADR-001..ADR-003}
- backend/    Express API (config, utils, middleware, routes, controllers,
              services, repositories, validators, jobs, docs/swagger.js,
              app.js, server.js, migrations/, seeds/, tests/)
- - mobile/     Flutter app — skeleton only (24 files). No modules/ folder, no data/ folder yet.
- .github/workflows/ backend-ci.yml, mobile-ci.yml
- Root        docker-compose.yml, README.md, PROJECT_STRUCTURE.txt, .gitignore

Backend layering:

routes -> controllers -> services -> repositories -> db

Transactions live in the service layer. RBAC enforced at route guard AND
ownership check inside services (BR-05).

## Git History (verified from git log)

| Commit | Subject |
|---|---|
| d01e6e9 (HEAD) | feat(phase-4.4): add admin module, scheduled jobs, and Swagger docs |
| 9937fa1 | feat(phase-4.4): complete batch 6B reviews, complaints, and notifications modules |
| bdfb906 | feat(appointments): add reject, no-show, and reschedule lifecycle endpoints |
| da3ee7d | feat(phase-4.3): implement slot discovery, appointment booking, and integration tests |
| e18484e | feat(phase-4.2): implement reference data, public directory, and integration tests |
| 35647b7 | feat(phase-4.1): implement backend bootstrap, auth, RBAC, and integration tests |
| 4fdd5e1 | chore(baseline): record project structure, migrations, seeds, and progress |
| ef6b5d6 | chore(phase-3): verify DB constraints and SO-3 concurrency tests |

Working tree at time of writing: only `docs/PROJECT_PROGRESS.md` is modified.

## Completed and Verified Tasks

| # | Task | Verified |
|---|---|---|
| 1 | Repository scaffolded; duplicate "scripts" block fixed in backend/package.json | Yes |
| 2 | 9 Knex migrations executed (Batch 1 run: 9 migrations) | Yes |
| 3 | 4 seed files executed (Ran 4 seed files) | Yes |
| 4 | Backend scaffolded (config, utils, middleware, app.js, server.js, Swagger) | Yes |
| 5 | Full SRS v1.0 baselined as primary specification | Yes |
| 6 | Phase 3 DB tests (setup, constraints, concurrency) | Yes (npm test green) |
| 7 | Git initialized; Phase 3 commits ef6b5d6, 4fdd5e1 | Yes |
| 8 | Phase 4.1 backend bootstrap + auth + RBAC + health | Yes (35647b7) |
| 9 | Phase 4.2 reference data + public directory | Yes (e18484e) |
| 10 | Phase 4.3 slot discovery + appointment booking + tests | Yes (da3ee7d) |
| 11 | Phase 4.4 Batch 6A extended appointments lifecycle | Yes (bdfb906) |
| 12 | Phase 4.4 Batch 6B reviews, complaints, notifications | Yes (9937fa1) |
| 13 | Phase 4.4 admin module, jobs, Swagger | Yes (d01e6e9) |

## File Change Log

Created in commit d01e6e9:

- backend/src/controllers/admin.controller.js
- backend/src/repositories/admin.repository.js
- backend/src/services/admin.service.js
- backend/src/validators/admin.validator.js
- backend/tests/integration/admin.test.js

Modified in commit d01e6e9:

- backend/src/app.js
- backend/src/docs/swagger.js
- backend/src/jobs/index.js
- backend/src/jobs/pendingExpiry.js
- backend/src/jobs/reminders.js
- backend/src/routes/admin.routes.js

Still modified (uncommitted at time of writing):

- docs/PROJECT_PROGRESS.md (this rewrite)

Deleted or renamed in this session: none.

## Resolved Contradictions (audit trail)

- P2 (progress file stopped at da3ee7d) — RESOLVED: git log confirms bdfb906, 9937fa1, d01e6e9.
- P3 ("19 tests" unverified) — RESOLVED: npm test shows 7/7 suites, 19/19 tests.
- P4 (suspected 0-byte src files) — RESOLVED: wc -c confirmed non-zero sizes.
- P5 (patient_id vs patients.user_id) — RESOLVED: feedback_notifications.test.js passes.

## Pending and Incomplete Tasks

| # | Task | Status |
|---|---|---|
| 1 | Commit this rewritten PROJECT_PROGRESS.md | Next |
| 2 | Phase 5.1: create mobile/lib/modules/ feature folders | Pending |
| 3 | Phase 5.2: implement Flutter auth module | Pending |
| 4 | Phase 5.3: directory + booking + appointments modules | Pending |
| 5 | Phase 5.4: notifications, doctor_dashboard, facility_admin, sysadmin | Pending |
| 6 | Phase 6: end-to-end integration + FCM | Pending |
| 7 | Phase 7: full test pyramid + security testing | Pending |
| 8 | Phase 8: docs, README, APK build | Pending |

## Database Status

- Dev DB: medical_connect_dev
- Test DB: medical_connect_test
- Migrations: 9 executed and verified
- Seeds: 4 executed and verified
- Extensions: pgcrypto, btree_gist

## Critical Business Rules Enforced at DB Level

| BR | Rule | Enforced by |
|---|---|---|
| BR-07/08 | One active appointment per slot | Partial UNIQUE INDEX on (doctor_id, facility_id, slot_start) WHERE status IN ('pending','approved') |
| BR-10 | No overlapping appointments per patient | EXCLUDE USING gist (patient_id WITH =, tstzrange(...) WITH &&) |
| BR-12 | Rejection reason >= 5 chars | CHECK constraint |
| BR-14 | Max 2 reschedules | CHECK + self-FK reschedule_of |
| BR-17 | One review per appointment | UNIQUE(appointment_id) on reviews |
| BR-18 | No physical delete | FKs ON DELETE RESTRICT + appointment_status_history |
| BR-21 | UTC storage | TIMESTAMPTZ |
| BR-22 | Lockout after 5 failed logins | failed_attempts + locked_until |

## Test and Verification Results (actual)

| Check | Command | Result |
|---|---|---|
| Migrations | npm run migrate | Passed (Batch 1: 9 migrations) |
| Seeds | npm run seed | Passed (Ran 4 seed files) |
| Full test suite | npm test | Passed: 7/7 suites, 19/19 tests |
| Admin batch commit | git commit | d01e6e9, 11 files changed, 779 insertions |

## Known Errors and Solutions

| Error | Cause | Solution |
|---|---|---|
| Duplicate "scripts" in package.json | Manual edit | Fixed |
| refresh_tokens 409 (same-second) | jti hash collision | Fixed via per-token jti UUIDs |
| Phase 3 test column mismatches | Hardcoded fixtures | Fixed via hasTable/insertExisting |
| patient_id vs patients.user_id | PK is user_id | Fixed in Batch 6B |

## Important Technical Decisions

| ID | Decision | Status |
|---|---|---|
| D1 | GetX for Flutter state management (SRS §8.2 / Q-08 permits BLoC or GetX; ADR-001) | Provisional |
| D2 | Knex for migrations and queries (ADR-002) | Adopted |
| D3 | Full SRS v1.0 baselined | Adopted |
| D4 | On-demand slot generation (ADR-003, SRS §6.11) | Adopted |
| D5 | UTC storage, EAT display (BR-21) | Adopted |

## Exact Next Task

1. Commit this file:

   git add docs/PROJECT_PROGRESS.md

   git commit -m "docs(progress): record Phase 4.4 admin batch, jobs, swagger, and verified 19/19 tests"

2. Verify:

   git status --short       (must be empty)

   git log --oneline -3     (new docs commit on top of d01e6e9)

3. Then begin Phase 5 by inspecting the mobile app:

   find mobile/lib -type f | sort

## Notes for the Next AI (Handoff)

- Do not restart the project. Backend Phase 4 complete and committed through d01e6e9. Tests green (19/19).
- Working tree clean after committing this file.
- Next milestone: Phase 5 (Flutter). Folders exist under mobile/lib/modules, but contents unknown; inspect before implementing.
- Out of scope per SRS §1.6.2: payments, telemedicine, EMR/lab, e-prescriptions, ambulance dispatch, insurance.
- Update this file after every verified development task.

## DEVELOPMENT CHANGELOG

### 2026-12-08 — Task 1: package.json fix + progress file

- Created: docs/PROJECT_PROGRESS.md
- Modified: backend/package.json
- Tests: none
- Remaining: DB tests, migrations, seeds

### 2026-12-09 — Task 2: DB test files

- Created: backend/tests/db/setup.js, constraints.test.js, concurrency.test.js
- Tests: not yet executed at this point

### 2026-12-09 — Task 3: DB setup + integration test inspection

- Error: createdb medical_connect_test -> role "wagnew" does not exist
- Solution: created PostgreSQL role wagnew and databases medical_connect_dev, medical_connect_test
- Tests: none

### 2026-12-09 — Task 4: audit + verification

- Commands run: git log, git status, wc -c, npm test
- Resolved contradictions P2, P3, P4, P5
- Verified: 7/7 suites, 19/19 tests

### 2026-12-09 — Task 5: commit Phase 4.4 admin batch

- Created (committed): admin.controller.js, admin.repository.js, admin.service.js, admin.validator.js, admin.test.js
- Modified (committed): app.js, swagger.js, jobs/index.js, jobs/pendingExpiry.js, jobs/reminders.js, routes/admin.routes.js
- Commit: d01e6e9 (11 files changed, 779 insertions)
- Tests: previously green (19/19)

### 2026-12-09 — Task 6: rewrite PROJECT_PROGRESS.md

- Modified: docs/PROJECT_PROGRESS.md (this rewrite)
- Next: commit this file; then begin Phase 5
### 2026-12-09 — Task 7: verified mobile/lib is skeleton only

- Commands: git status, git commit eecbb24, find mobile/lib -type f | sort
- Finding: mobile/lib/modules/ and mobile/lib/data/ do NOT exist
- Updated: architecture line + pending task 2
- Next: Phase 5.2 — create modules/ tree + auth feature