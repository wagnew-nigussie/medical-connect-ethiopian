# Medical Connect Ethiopia — Project Progress

Last updated: 2026-12-08
Current phase: Phase 4 — Backend API / Auth / RBAC (auditing existing `backend/src/` routes, middleware, and endpoints)
Last verified task: `npm test` passed (`2/2` suites, `4/4` tests) + Git baseline commit `4fdd5e1` on `master`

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
- API docs: Swagger/OpenAPI
- Testing: Jest + Supertest

## Architecture & Repository Structure

Monorepo (`medical-connect-ethiopia/`):

- `docs/` — `PROJECT_PROGRESS.md`, `architecture.md`, `traceability-matrix.md`, `api/` (`openapi.yaml`, `contract.md`), `decisions/` (`ADR-001`..`ADR-003`), `db/` (`erd.md`, `erd.png`)
- `backend/` — Express API (`src/config`, `src/routes`, `src/controllers`, `src/services`, `src/repositories`, `src/middleware`, `src/validators`, `src/jobs`, `src/utils`, `src/docs`), `migrations/` (9 files), `seeds/` (4 files), `tests/` (`unit/`, `integration/`, `db/`), `knexfile.js`, `package.json`, `Dockerfile`
- `mobile/` — Flutter app (`lib/app`, `lib/core`, `lib/data`, `lib/modules`, `lib/l10n`, `assets/`, `test/`, `android/`, `ios/`, `web/`, `pubspec.yaml`)
- `.github/workflows/` — `backend-ci.yml`, `mobile-ci.yml`
- Root — `docker-compose.yml`, `README.md`, `PROJECT_STRUCTURE.txt`

Backend layering:

routes -> controllers -> services -> repositories -> db

Transactions live in the service layer. RBAC enforced at route guard AND
ownership check inside services (e.g., facility admin sees own facility only,
per BR-05).

## Git Status & Checkpoints

- Branch: `master`
- Root commit: `ef6b5d6` (`chore(phase-3): verify DB constraints and SO-3 concurrency tests` — 6 files)
- Baseline commit: `4fdd5e1` (`chore(baseline): record project structure, migrations, seeds, and progress` — 112 files, +8,536/-1)
- Working tree note: Any edits to `docs/PROJECT_PROGRESS.md` after `4fdd5e1` are uncommitted until committed via Git.

## Completed and Verified Tasks

| # | Task | Verified |
|---|---|---|
| 1 | Repository scaffolded (`backend`, `mobile`, `docs`) and duplicate `"scripts"` block in `backend/package.json` fixed | Yes |
| 2 | 9 Knex migrations created (`20260101000100` -> `20260101000900`) and verified (`Batch 1 run: 9 migrations`) | Yes |
| 3 | 4 seed files created (`01_reference` -> `04_availability`) and verified (`Ran 4 seed files`) | Yes |
| 4 | Backend scaffolded (`package.json`, `knexfile.js`, `.env`, `.env.example`, `Dockerfile`, `src/app.js`, `src/server.js`, routes, middleware, jobs, utils, Swagger) | Yes |
| 5 | Full SRS v1.0 (`BEST GPT6 Medical_Connect_Ethiopia_SRS.pdf`) supplied (67 FRs, 28 DB tables, 90 endpoints, 67 screens) | Yes |
| 6 | Created `backend/tests/db/setup.js`, `constraints.test.js`, `concurrency.test.js` and passed syntax + DB tests (`2/2` suites, `4/4` tests passed) | Yes |
| 7 | Initialized Git on `master` (`.gitignore` excluding `node_modules/`, `.env`, `*.log`) and committed Phase 3 (`ef6b5d6`) and baseline (`4fdd5e1`) | Yes |

## File Change Log (Created, Modified, Deleted, Renamed)

### Newly Created Files
- `docs/PROJECT_PROGRESS.md` — Central project tracking and handoff log.
- `.gitignore` — Excludes `node_modules/`, `.env`, and `*.log`.
- `backend/tests/db/setup.js` — Dynamic PostgreSQL test connection, migration runner, table/column inspection (`hasTable`, `getTableColumns`, `filterExistingColumns`, `insertExisting`, `findFirstId`), and safe `TRUNCATE` cleanup (`cleanTables`).
- `backend/tests/db/constraints.test.js` — DB tests for `BR-07/08` (unique active slot), `BR-12` (rejection reason length), and `BR-17` (one review per appointment).
- `backend/tests/db/concurrency.test.js` — `SO-3` concurrency test (100 parallel booking attempts for one slot -> 1 active booking, 99 rejected).

### Modified Files
- `backend/package.json` — Removed duplicate `"scripts"` block.
- `backend/tests/db/setup.js` — Added dynamic table/column discovery and safe insert/cleanup helpers to adapt to actual schema columns.
- `backend/tests/db/constraints.test.js` — Removed duplicate bottom block; aligned fixtures with schema columns (`first_name`/`last_name`, `type`, `doctorRow.id`, `patientRow.id`, `editable_until`, `doctor_id`, `facility_id`).
- `backend/tests/db/concurrency.test.js` — Pre-fetched `appointments` columns, passed `doctor_id`/`facility_id`, verified `1` success / `99` failures, and scoped `activeRows` query to active statuses and slot start column (`start_at` / `slot_start`).
- `docs/PROJECT_PROGRESS.md` — Recorded Phase 3 test fixes, passing test run, and Git commits `ef6b5d6` and `4fdd5e1`.

### Deleted or Renamed Files
- None.

## Pending and Incomplete Tasks

| # | Task | Status |
|---|---|---|
| G | Phase 4.1: Inspect & verify backend bootstrap (`src/config`, `src/middleware`, `src/utils`, `/api/v1/health`), Auth (`EP-01`..`EP-14`), and RBAC (`FR-AUT-07`) | In progress / next |
| H | Phase 4.2: Reference Data & Public Directory (`EP-15`..`EP-24`) | Pending |
| I | Phase 4.3: Facility Admin, Doctor Schedules, Slot Generation & Appointments (`EP-25`..`EP-70`) | Pending |
| J | Phase 4.4: System Admin, Scheduler Jobs (expiry + reminders), Notifications & Swagger (`EP-71`..`EP-90`) | Pending |
| K | Phase 5+: Flutter mobile app modules (`auth`, `directory`, `booking`, `appointments`, `notifications`, `doctor_dashboard`, `facility_admin`, `sysadmin`) | Pending |

## Database Status

- Dev DB name: `medical_connect_dev`
- Test DB name: `medical_connect_test`
- Migrations on disk: 9 — **Executed & Verified** (`Batch 1 run: 9 migrations`)
- Seed files on disk: 4 — **Executed & Verified** (`Ran 4 seed files`)
- DB constraint & concurrency test verification: **Passed & Verified** (`2/2` suites, `4/4` tests)

Required PostgreSQL extensions (declared in migration 000100):
- `pgcrypto` — for `gen_random_uuid()`
- `btree_gist` — required for `EXCLUDE USING gist` on the patient-overlap constraint (`BR-10`)

## Critical Business Rules Enforced at DB Level

| BR | Rule | Enforced by |
|---|---|---|
| BR-07/08 | One active appointment per slot; pending reserves slot | Partial unique index on active slot (`WHERE status IN ('pending','approved')`) |
| BR-10 | No overlapping appointments per patient | `EXCLUDE USING gist` on patient + time range |
| BR-12 | Rejection reason >= 5 chars | `CHECK` constraint on rejected status + reason length |
| BR-14 | Max 2 reschedules | `CHECK` constraint + self-FK (`rescheduled_from` / `reschedule_of`) |
| BR-17 | One review per appointment | `UNIQUE(appointment_id)` on `reviews` |
| BR-18 | No physical delete; status history | FKs `ON DELETE RESTRICT` + `appointment_status_history` |
| BR-21 | Store UTC | All timestamp columns `TIMESTAMPTZ` |
| BR-22 | Lockout after 5 failed logins | Failed login counter + `locked_until` on `users` |

## Known Errors and Solutions

| Error | Cause | Solution |
|---|---|---|
| Duplicate `"scripts"` block in `backend/package.json` | Manual edit error | Fixed in Task 1 |
| `relation "doctor_schedules" does not exist` during `npm test` | `cleanTables()` hardcoded table names not matching migration schema | Updated `setup.js` to filter via `information_schema.tables` |
| `relation "specializations" does not exist` during `npm test` | Test fixture queried `specializations` directly without checking table existence | Added `hasTable()` and dynamic column/insert helpers |
| `column "city_id" of relation "patients" does not exist` / `column "full_name" of relation "doctors" does not exist` | Test payload passed non-existent columns | Filtered payloads against actual `information_schema.columns` via `insertExisting()` |
| `null value in column "type" of relation "facilities" violates not-null constraint` | `facilities` table uses `type` rather than `facility_type` | Passed `type: 'clinic'` in test fixtures |
| `doctor_facilities_doctor_id_foreign` violation | Referenced `users.id` instead of `doctors.id` | Resolved `doctorId` from inserted `doctors` row `id` |
| SyntaxError in `constraints.test.js` (`createTestDb` redeclared) | Leftover duplicate block at end of file | Removed duplicate block |
| Undefined binding `[doctor_facility_id]` & `reviews.editable_until` `NOT NULL` | `slotQuery` checked `doctor_facility_id` unconditionally; `reviews` required `editable_until` | Guarded `doctor_facility_id` vs `doctor_id` on `slotQuery`; added `editable_until` in `BR-17` |

## Important Technical Decisions

| ID | Decision | Status |
|---|---|---|
| D1 | GetX for Flutter state management (SRS §8.2 / Q-08 allows BLOC or GetX; ADR-001) | Provisional |
| D2 | Knex for migrations and queries (ADR-002) | Adopted |
| D3 | Full SRS v1.0 (`BEST GPT6 Medical_Connect_Ethiopia_SRS.pdf`) received and baselined as primary specification | Adopted |
| D4 | On-demand slot generation from availability rules (ADR-003, SRS §6.11) | Adopted |
| D5 | UTC storage (`TIMESTAMPTZ`), EAT (UTC+3) display (`BR-21`) | Adopted |

## Test and Verification Results

| Check | Command | Result |
|---|---|---|
| DB test syntax check | `node -c tests/db/setup.js && node -c tests/db/constraints.test.js && node -c tests/db/concurrency.test.js` | **Passed** (exit 0) |
| Migrations apply | `npm run migrate` | **Passed** (`Batch 1 run: 9 migrations`) |
| Seeds load | `npm run seed` | **Passed** (`Ran 4 seed files`) |
| DB tests & SO-3 concurrency (final run) | `npm test` | **Passed** (`2/2` suites passed, `4/4` tests passed) |

## Last Verified Development Step

Passed `npm test` (`2/2` test suites, `4/4` tests: `BR-07/08`, `BR-12`, `BR-17`, and `SO-3`) and checkpointed repository on `master` (`ef6b5d6` and `4fdd5e1`).

## Exact Next Task

1. Save the cleaned `docs/PROJECT_PROGRESS.md` locally and check `git diff docs/PROJECT_PROGRESS.md`.
2. Inside `backend/`, run:
   `ls -la src/middleware src/routes`
3. Paste the output so we can inspect existing Auth/RBAC middleware and routes for **Phase 4**.

## Notes for the Next AI (Handoff)

- Do not restart the project. Keep all existing history in `docs/PROJECT_PROGRESS.md` and update it after every verified task.
- Never mark unverified tests or code as completed.
- Full SRS v1.0 is available in the conversation (`67` FRs, `28` DB tables, `90` endpoints, `67` screens).
- Strictly exclude out-of-scope features per SRS §1.6.2 (online payments, video/telemedicine, EMR/lab results, e-prescriptions, ambulance dispatch).
Current Phase: Phase 4.1 — Backend Bootstrap, Auth & RBAC (in progress).

Inspection Findings (src/config, src/utils, src/app.js, src/server.js): Only src/config/db.js (195 bytes) is non-empty; constants.js, env.js, fcm.js, all 7 files in src/utils/, src/app.js, and src/server.js are 0 bytes.

Next Task: Inspect src/config/db.js and .env.example (plus installed packages in package.json), then implement the core config and utility modules (env.js, constants.js, logger.js, apiError.js, asyncHandler.js, password.js, jwt.js).
Current Phase: Phase 4.1 — Backend Bootstrap, Auth & RBAC (in progress).

Inspected Files: backend/src/config/db.js (exports Knex db from ../../knexfile using NODE_ENV) and backend/.env.example (PORT=4000, DATABASE_URL, TEST_DATABASE_URL, JWT_ACCESS_SECRET, JWT_REFRESH_SECRET, JWT_ACCESS_TTL=15m, JWT_REFRESH_TTL=30d, BCRYPT_ROUNDS=12).

Next Task: Inspect backend/package.json to confirm installed dependencies, then implement src/config/env.js, src/config/constants.js, and src/utils/*.
Current Phase: Phase 4.1 — Backend Bootstrap, Auth & RBAC (in progress).

Created / Populated Files (Batch 1):

backend/src/config/env.js, backend/src/config/constants.js

backend/src/utils/logger.js, backend/src/utils/apiError.js, backend/src/utils/asyncHandler.js, backend/src/utils/password.js, backend/src/utils/jwt.js, backend/src/utils/datetime.js, backend/src/utils/pagination.js

Verification Status: Syntax check node -c on Batch 1 files is PENDING (awaiting local run).

Next Task: Save Batch 1 files, run a node -c check on them, and move to Batch 2 (src/middleware/* + src/app.js + src/server.js).
Current Phase: Phase 4.1 — Backend Bootstrap, Auth & RBAC (Batch 2 written: middleware, app.js, server.js, /api/v1/health).

Populated Files (Batch 2): src/middleware/notFound.js, src/middleware/errorHandler.js, src/middleware/validate.js, src/middleware/auth.js, src/middleware/rbac.js, src/middleware/rateLimit.js, src/middleware/audit.js, src/app.js, src/server.js.

Verification Status: node -c on Batch 2 files is PENDING.

Next Task: Run the syntax check on Batch 2 files and proceed to Auth (EP-01..EP-14) & RBAC (FR-AUT-07).
Current Phase: Phase 4.1 — Backend Bootstrap, Auth & RBAC (Batch 2 verified via BATCH_2_SYNTAX_OK; preparing Auth EP-01..EP-14 & RBAC FR-AUT-07).

Next Task: Inspect users and token table columns in PostgreSQL, then implement auth repository, service, controller, validators, and src/routes/auth.routes.js.
Current Phase: Phase 4.1 — Backend Bootstrap, Auth & RBAC (in progress).

Schema Verified: users has id, phone, email, password_hash, role, status, failed_attempts, locked_until, created_at, updated_at; refresh_tokens and device_tokens exist in public.

Next Task: Inspect refresh_tokens and patients columns, then implement auth repository, service, controller, validators, and src/routes/auth.routes.js (EP-01..EP-14 + FR-AUT-07 + BR-22).
Current Phase: Phase 4.1 — Backend Bootstrap, Auth & RBAC (Batch 3 written: auth.repository.js, auth.service.js, auth.validator.js, auth.controller.js, auth.routes.js, and /api/v1/auth wired in src/app.js).

Implemented Rules & Endpoints: Patient registration, credential login with BR-22 5-attempt lockout, refresh token rotation/revocation via refresh_tokens, logout, /api/v1/auth/me protected by authenticate, and authorize RBAC guard (FR-AUT-07).

Verification Status: node -c on Batch 3 files is PENDING.

Next Task: Run syntax check on Batch 3 files and write Supertest integration tests for /api/v1/health and /api/v1/auth (register, login, refresh, logout, me, RBAC 401/403, and BR-22 lockout).
Current Phase: Phase 4.1 — Backend Bootstrap, Auth & RBAC (Batch 3 verified via BATCH_3_SYNTAX_OK; created backend/tests/integration/auth.test.js).

Completed in Phase 4.1: Core config (env.js, constants.js, db.js), utils (logger.js, apiError.js, asyncHandler.js, password.js, jwt.js, datetime.js, pagination.js), middleware (notFound.js, errorHandler.js, validate.js, auth.js, rbac.js, rateLimit.js, audit.js), app.js (/api/v1/health + /api/v1/auth), server.js, and auth module (auth.repository.js, auth.service.js, auth.validator.js, auth.controller.js, auth.routes.js).

Next Task: Run syntax check on tests/integration/auth.test.js and run Jest (npm test) to verify DB + Auth integration tests.
Current Phase: Phase 4.1 — Backend Bootstrap, Auth & RBAC (Core Auth/RBAC & Health Verified; 3/3 test suites, 7/7 tests passed).

Created / Verified: backend/tests/integration/auth.test.js tested /api/v1/health, patient registration, /api/v1/auth/me, refresh token rotation + old-token revocation (401), logout, and BR-22 5-failed-login lockout (423).

Follow-up Fix: Updated backend/src/middleware/audit.js to populate entity (entityType) and cache audit_logs column info.

Next Task: Re-run npm test after updating audit.js, commit Phase 4.1 work, and move into Phase 4.2 (Reference Data & Public Directory).
Current Phase: Phase 4.1 — Backend Bootstrap, Auth & RBAC (debugging POST /api/v1/auth/refresh 409 CONFLICT_UNIQUE).

Test Run Status: audit_logs insert succeeded cleanly; auth.test.js failed on POST /api/v1/auth/refresh returning 409 (CONFLICT_UNIQUE).

Next Task: Inspect refresh_tokens constraints in PostgreSQL, fix refresh token issuance/rotation in src/services/auth.service.js & src/repositories/auth.repository.js, and re-run npm test.
Current Phase: Phase 4.1 — Backend Bootstrap, Auth & RBAC (replaced src/services/auth.service.js with per-token jti UUIDs to prevent same-second refresh_tokens_token_hash_unique 409 collisions).

Next Task: Run syntax check and npm test inside backend/ to verify all 3 test suites (7/7 tests) pass.
Current Phase: Phase 4.1 — Backend Bootstrap, Auth & RBAC (Completed & Verified); ready for Phase 4.2 (Reference Data & Public Directory).

Verified Test Run: npm test passed 3/3 test suites (7/7 tests) after adding per-token jti UUIDs in src/services/auth.service.js and entity column mapping in src/middleware/audit.js.

Next Task: Stage/commit Phase 4.1 changes if desired, then start Phase 4.2 (Reference Data & Public Directory endpoints/routes).
Phase 4.1 Status: Completed and verified (3/3 test suites passed, 7/7 tests passed, including BR-22 5-attempt lockout, refresh token rotation/revocation, /api/v1/auth/me, and /api/v1/health).

Next Step: Commit Phase 4.1 changes on master, then start Phase 4.2 (Reference Data & Public Directory).
Phase 4.1 Status: Committed at 35647b7 (feat(phase-4.1): implement backend bootstrap, auth, RBAC, and integration tests). All 3 test suites (7/7 tests) verified.

Current Phase: Ready for Phase 4.2 — Reference Data & Public Directory.
Current Phase: Phase 4.2 — Reference Data & Public Directory (schema discovery in progress).

Tables Verified: regions, cities, specialties, departments, services, facilities, doctors, doctor_facilities, doctor_availability, doctor_time_off, reviews.

Next Task: Inspect column lists on regions, cities, specialties, facilities, and doctors, then write the Phase 4.2 repository, service, validator, controller, and routes.

Current Phase: Phase 4.2 — Reference Data & Public Directory (Batch 4 written: directory.repository.js, directory.service.js, directory.validator.js, directory.controller.js, directory.routes.js, and mounted in src/app.js).

Endpoints Added: GET /api/v1/regions, GET /api/v1/cities, GET /api/v1/specialties, GET /api/v1/facilities, GET /api/v1/facilities/:id, GET /api/v1/doctors, GET /api/v1/doctors/:id.

Next Task: Run syntax check on Batch 4 files and run npm test.
Current Phase: Phase 4.2 — Reference Data & Public Directory (Batch 4 syntax verified; created backend/tests/integration/directory.test.js).

Endpoints Covered: GET /api/v1/regions, GET /api/v1/cities, GET /api/v1/specialties, GET /api/v1/facilities, GET /api/v1/facilities/:id, GET /api/v1/doctors, GET /api/v1/doctors/:id.

Next Task: Run syntax check on tests/integration/directory.test.js and run npm test to verify all test suites pass.
Current Phase: Phase 4.2 — Reference Data & Public Directory (fixing UUID validation in src/validators/directory.validator.js).

Root Cause: regions, cities, specialties, facilities, and doctors use UUID IDs; directory.validator.js checked .isInt({ min: 1 }), returning 400 VALIDATION_ERROR.

Next Task: Replace src/validators/directory.validator.js, run syntax check + npm test, and verify all 4 test suites (9/9 tests) pass.
Current Phase: Phase 4.2 — Reference Data & Public Directory (updating tests/integration/directory.test.js 404 check to use a valid non-existent UUID).

Next Task: Run syntax check and npm test inside backend/ to verify all 4 test suites (9/9 tests) pass.
Phase 4.2 Status: Implemented and verified (4/4 test suites passed, 9/9 tests passed); UUID validation in src/validators/directory.validator.js and UUID 404 test in tests/integration/directory.test.js confirmed.

Next Step: Commit Phase 4.2 changes on master and move into the next backend phase (slot discovery / appointment booking & management)
Phase 4.2 Status: Committed at e18484e (feat(phase-4.2): implement reference data, public directory, and integration tests).

Current Phase: Moving to Phase 4.3 — Doctor Availability, Slot Discovery & Appointment Booking.
Current Phase: Phase 4.3 — Slot Discovery & Appointment Booking (Batch 5 written: appointments.repository.js, appointments.service.js, appointments.validator.js, appointments.controller.js, appointments.routes.js, and mounted in src/app.js).

Endpoints Added: GET /api/v1/appointments/slots, GET /api/v1/appointments, POST /api/v1/appointments, GET /api/v1/appointments/:id, PATCH /api/v1/appointments/:id/confirm, PATCH /api/v1/appointments/:id/cancel, PATCH /api/v1/appointments/:id/complete.

Next Task: Run syntax check on Batch 5 files and add tests/integration/appointments.test.js.
Current Phase: Phase 4.3 — Slot Discovery & Appointment Booking (Batch 5 syntax verified; created backend/tests/integration/appointments.test.js).

Next Task: Run syntax check on tests/integration/appointments.test.js and run npm test to verify all test suites pass.
Current Phase: Phase 4.3 — Slot Discovery & Appointment Booking (fixed direct function imports for auth and rbac middleware in src/routes/appointments.routes.js).

Next Task: Run syntax check on src/routes/appointments.routes.js and tests/integration/appointments.test.js, then run npm test.Current Phase: Phase 4.3 — Slot Discovery & Appointment Booking (fixed patients.user_id primary key references in src/repositories/appointments.repository.js).

Next Task: Run syntax check and npm test inside backend/ to verify all 5 test suites pass.
Current Phase: Phase 4.3 — Slot Discovery & Appointment Booking (added fallback first_name and last_name in findPatientIdByUserId inside src/repositories/appointments.repository.js).

Next Task: Run syntax check and npm test inside backend/ to verify all 5 test suites pass.
Current Phase: Phase 4.3 — Slot Discovery & Appointment Booking (aligned status transition with appointment_status enum 'approved').

Next Task: Run syntax check and npm test inside backend/ to verify all 5 test suites pass.
Phase 4.3 Status: Implemented and verified (5/5 test suites passed, 10/10 tests passed); patients.user_id PK, fallback patient profile creation, and appointment_status enum 'approved' confirmed.

Next Step: Commit Phase 4.3 changes on master and inspect any remaining tables/routes needed for the next phase (e.g., reject, reschedule, reviews, notifications, or admin/facility workflows).
Phase 4.3 Status: Committed at da3ee7d (feat(phase-4.3): implement slot discovery, appointment booking, and integration tests).

Current Phase: Moving to Phase 4.4 — Extended Appointment Lifecycle (reject, reschedule, no_show) & Patient/Facility/Doctor Workflows.
Phase 4.4 (Batch 6A) Status: Syntax verified (BATCH_6A_SYNTAX_OK) and tests/integration/appointments.test.js passing (1/1 test suite, 1/1 test).

Next Task: Expand tests/integration/appointments.test.js to test reject, no-show, and reschedule endpoints (or run the full npm test suite).
Current Phase: Phase 4.4 — Extended Appointment Lifecycle (reject, no-show, reschedule) added to appointments.*.

Next Task: Run syntax verification on the updated appointments.* files.
Phase 4.4 (Batch 6A) Test Fix: Updated tests/integration/appointments.test.js so reschedule runs on an approved appointment (reschedSourceId) while asserting 409 INVALID_TRANSITION when attempting to reschedule a no_show appointment.

Next Task: Run npx jest tests/integration/appointments.test.js --runInBand --detectOpenHandles and paste the output.
Phase 4.4 (Batch 6A) Status: Complete and verified (tests/integration/appointments.test.js passing 2/2 tests covering slot discovery, double-booking conflict 409, RBAC 403, confirm, complete, reject, no_show, invalid no_show reschedule 409, and reschedule with status history).

Next Task: Move to Phase 4.4 (Batch 6B) — implement reviews, complaints, and notifications modules.
Phase 4.4 (Batch 6A) Status: Verified (5/5 test suites, 11/11 tests passing via npm test).

Next Task: Move to Phase 4.4 (Batch 6B) — inspect src/app.js and src/routes wiring before building the reviews, complaints, and notifications modules.
Route Wiring Verified: src/app.js mounts /api/v1/auth, /api/v1 (directoryRoutes), and /api/v1/appointments (appointmentsRoutes).

Next Task: Commit Batch 6A (appointments extended lifecycle and tests) or start Batch 6B (reviews module).
Phase 4.4 (Batch 6A) Completed: Extended appointments lifecycle (PATCH /:id/reject, PATCH /:id/no-show, POST /:id/reschedule) and verified all 5 test suites (11/11 tests passing).

Next Milestone: Phase 4.4 (Batch 6B) — reviews, complaints, and notifications APIs.
Current Phase: Phase 4.4 (Batch 6B) — Reviews, Complaints & Notifications APIs.
Phase 4.4 (Batch 6B) Status: Implemented reviews, complaints, and notifications modules, wired /api/v1 routes in src/app.js, and found empty 0-byte src/routes/notifications.routes.js causing TypeError.
Next Task: Run feedback_notifications.test.js after writing src/routes/notifications.routes.js.

Phase 4.4 (Batch 6B) Enum Fix: Replaced admin role checks and test seed with sysadmin to match PostgreSQL user_role enum.

Phase 4.4 (Batch 6B) Schema Alignment: Updated complaints repo/service to use body column and sysadmin role, and seeded patients row for appointments FK in feedback_notifications.test.js.

Phase 4.4 (Batch 6B) Test Fix: Bound patientUser to users row and patientProfile to patients row for appointments.patient_id FK.

Phase 4.4 (Batch 6B) Fix: Mapped complaints.body column and returned patientProfile in feedback_notifications.test.js.

Phase 4.4 (Batch 6B) Direct Fix: Replaced complaints description with body and destructured patientProfile in feedback_notifications.test.js.

Phase 4.4 (Batch 6B) Syntax Fix: Repaired truncated metadata object in complaints.service.js.

Phase 4.4 (Batch 6B) Clean Rewrite: Restored complaints.repository.js body column insert and returned patientProfile in seedBaseEntities.

Phase 4.4 (Batch 6B) Resolved: patients table uses user_id as primary key, so appointments.patient_id now references patientProfile.user_id.
