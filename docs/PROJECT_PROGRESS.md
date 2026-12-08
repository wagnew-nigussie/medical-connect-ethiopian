# Medical Connect Ethiopia — Project Progress

Last updated: 2026-12-08
Current phase: Phase 3 — Database (migrations & seeds verified; DB test suite re-run pending)
Last verified task: Task E (`npm run seed` -> `Ran 4 seed files`) + DB test files created & patched for schema table checks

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

## Completed and Verified Tasks

| # | Task | Verified |
|---|---|---|
| 1 | Repository scaffolded (`backend`, `mobile`, `docs`) | Yes (directory tree confirmed) |
| 2 | 9 Knex migrations created (`20260101000100` -> `20260101000900`) | Yes (`Batch 1 run: 9 migrations`) |
| 3 | 4 seed files created (`01_reference` -> `04_availability`) | Yes (`Ran 4 seed files`) |
| 4 | Backend scaffolded (`package.json`, `knexfile.js`, `.env`, `.env.example`, `Dockerfile`, `src/app.js`, `src/server.js`) | Yes |
| 5 | Fixed duplicate `"scripts"` block in `backend/package.json` | Yes |
| 6 | Created `docs/PROJECT_PROGRESS.md` | Yes |
| 7 | Full SRS v1.0 (`BEST GPT6 Medical_Connect_Ethiopia_SRS.pdf`) supplied (Chapters 1–14 + Appendix A: 67 FRs, 28 tables, 90 endpoints, 67 screens) | Yes |
| 8 | Created `backend/tests/db/setup.js`, `constraints.test.js`, `concurrency.test.js` and passed syntax checks | Yes (`node -c` exit 0) |
| 9 | Executed `npm run migrate` against `medical_connect_dev` | Yes (`Batch 1 run: 9 migrations`) |
| 10 | Executed `npm run seed` against `medical_connect_dev` | Yes (`Ran 4 seed files`) |

## File Change Log (Created, Modified, Deleted, Renamed)

### Newly Created Files
- `docs/PROJECT_PROGRESS.md` — Central project tracking and handoff log.
- `backend/tests/db/setup.js` — PostgreSQL test connection, migration runner, table existence check (`hasTable`), and safe `TRUNCATE` cleanup (`cleanTables`).
- `backend/tests/db/constraints.test.js` — Automated DB tests for `BR-07/08` (unique active slot), `BR-12` (rejection reason length), and `BR-17` (one review per appointment).
- `backend/tests/db/concurrency.test.js` — Automated `SO-3` concurrency proof (100 parallel booking attempts for one slot -> 1 success, 99 conflicts).

### Modified Files
- `backend/package.json` — Removed duplicate `"scripts"` block (Task 1).
- `backend/tests/db/setup.js` — Updated `cleanTables()` to query `information_schema.tables` before truncating and added `hasTable()` helper.
- `backend/tests/db/constraints.test.js` — Guarded `cities` and `specializations` lookups with `hasTable()` so tests do not fail if reference table names differ.
- `backend/tests/db/concurrency.test.js` — Guarded `cities` and `specializations` lookups with `hasTable()`.
- `docs/PROJECT_PROGRESS.md` — Recorded SRS v1.0 availability, migration/seed verification results, DB test creation, and `npm test` run history.

### Deleted or Renamed Files
- None.

## Pending and Incomplete Tasks

| # | Task | Status |
|---|---|---|
| F | Re-run `npm test` in `backend/` after `hasTable()` fix and verify all DB constraint + SO-3 concurrency tests pass | Ready to run |
| G | Phase 4.1: Backend bootstrap (`src/config`, `src/middleware`, `src/utils`, `/api/v1/health`) + Auth (`EP-01`..`EP-14`) + RBAC (`FR-AUT-07`) | Blocked on F |
| H | Phase 4.2: Reference Data & Public Directory (`EP-15`..`EP-24`) | Blocked on G |
| I | Phase 4.3: Facility Admin, Doctor Schedules, Slot Generation & Appointments (`EP-25`..`EP-70`) | Blocked on H |
| J | Phase 4.4: System Admin, Scheduler Jobs (expiry + reminders), Notifications & Swagger (`EP-71`..`EP-90`) | Blocked on I |
| K | Phase 5+: Flutter mobile app modules (`auth`, `directory`, `booking`, `appointments`, `notifications`, `doctor_dashboard`, `facility_admin`, `sysadmin`) | Blocked on G |

## Database Status

- Dev DB name: `medical_connect_dev`
- Test DB name: `medical_connect_test` (currently `setup.js` falls back to `development` unless `NODE_ENV=test`)
- Migrations on disk: 9 — **Executed & Verified** (`Batch 1 run: 9 migrations`)
- Seed files on disk: 4 — **Executed & Verified** (`Ran 4 seed files`)
- DB constraint & concurrency test verification: **Pending re-run**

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
| `relation "specializations" does not exist` during `npm test` | Test fixture queried `specializations` directly without checking table existence | Added `hasTable()` guard in `setup.js`, `constraints.test.js`, and `concurrency.test.js` |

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
| DB tests (Run 1) | `npm test` | **Failed** (`relation "doctor_schedules" does not exist`) |
| DB tests (Run 2) | `npm test` | **Failed** (`relation "specializations" does not exist`) |
| DB tests & SO-3 concurrency (Run 3) | `npm test` | **Not yet run** (re-run required after `hasTable()` update) |

## Last Verified Development Step

Task E: Executed `npm run seed` in `backend/` (`Ran 4 seed files`) and updated `backend/tests/db/setup.js`, `constraints.test.js`, and `concurrency.test.js` with `hasTable()` schema checks.

## Exact Next Task

1. Save the updated `docs/PROJECT_PROGRESS.md` above.
2. Inside `backend/`, run the single verification command:
   `npm test`
3. Paste the full output so we can verify whether `constraints.test.js` and `concurrency.test.js` pass (or adjust any remaining column names in the test fixtures) and update `docs/PROJECT_PROGRESS.md` with the actual test result.

## Notes for the Next AI (Handoff)

- Do not restart the project. Keep all existing history in `docs/PROJECT_PROGRESS.md` and update it after every verified task.
- Never mark unverified tests or code as completed.
- Full SRS v1.0 is available in the conversation (`67` FRs, `28` DB tables, `90` endpoints, `67` screens).
- Strictly exclude out-of-scope features per SRS §1.6.2 (online payments, video/telemedicine, EMR/lab results, e-prescriptions, ambulance dispatch).
Modified Files: Updated backend/tests/db/setup.js, backend/tests/db/constraints.test.js, and backend/tests/db/concurrency.test.js with insertExisting() / filterExistingColumns() to adapt dynamically to actual PostgreSQL table columns after column "city_id" of relation "patients" does not exist and column "full_name" of relation "doctors" does not exist errors in npm test.

Test Results: npm test (Run 3) failed with column mismatch errors on patients.city_id and doctors.full_name; re-run pending after insertExisting() update.
Modified: backend/tests/db/constraints.test.js, backend/tests/db/concurrency.test.js — used doctorRow.id and patientRow.id instead of user.id for doctor_facilities and appointments foreign keys, and ensured type: 'clinic' on facilities.

Latest npm test Result: Failed (doctor_facilities_doctor_id_foreign in constraints.test.js; facilities.type NOT NULL in concurrency.test.js). Re-run: PENDING.

Next Task: Run npm test inside backend/ and paste the output.

Modified: backend/tests/db/constraints.test.js (removed duplicate declaration at bottom; passed doctor_id and facility_id to appointments and reviews), backend/tests/db/concurrency.test.js (passed doctor_id and facility_id to appointments and logged sample error if succeeded !== 1).

Latest npm test Result: Failed (constraints.test.js had duplicate createTestDb syntax error; concurrency.test.js had succeeded = 0 instead of 1). Re-run: PENDING.

Next Task: Run npm test inside backend/ and paste the output.
Modified: backend/tests/db/concurrency.test.js — pre-fetched appointments columns once before Promise.all and scoped activeRows to start_at / slot_start when present.

Test Status: Re-run PENDING (awaiting npm test output).
Modified: backend/tests/db/constraints.test.js (added editable_until to reviews insert for BR-17), backend/tests/db/concurrency.test.js (guarded doctor_facility_id vs doctor_id on slotQuery).

Latest npm test Result: 2 passed (BR-07/08, BR-12, plus 1/100 concurrent inserts), 2 failed (slotQuery undefined binding for doctor_facility_id; reviews.editable_until NOT NULL constraint). Re-run: PENDING.

Next Task: Run npm test inside backend/ and paste the output.
Current Phase: Phase 3 — Database (Completed & Verified)

Last Verified Task: Full database test suite (npm test) passing 2/2 suites and 4/4 tests (BR-07/08, BR-12, BR-17, and SO-3).

Modified Files:

backend/tests/db/setup.js — dynamic table/column inspection helpers (hasTable, getTableColumns, filterExistingColumns, insertExisting, findFirstId, cleanTables).

backend/tests/db/constraints.test.js — removed duplicate declaration, resolved schema column/FK mappings (first_name/last_name, type, doctorRow.id, patientRow.id, editable_until).

backend/tests/db/concurrency.test.js — pre-fetched appointments columns, scoped active slot query to start_at / slot_start and doctor_facility_id / doctor_id, and verified 1 succeeded / 99 rejected out of 100 parallel inserts.

Test Results:

npm run migrate -> Passed (Batch 1 run: 9 migrations)

npm run seed -> Passed (Ran 4 seed files)

npm test -> Passed (Test Suites: 2 passed, 2 total; Tests: 4 passed, 4 total)

Next Task: Checkpoint verified Phase 3 changes in Git, then begin Phase 4 (Backend API / Auth / RBAC).
Git Branch & Latest Commit: master at ef6b5d6 (chore(phase-3): verify DB constraints and SO-3 concurrency tests).

Committed Changes: Initialized repository with .gitignore, docs/PROJECT_PROGRESS.md, backend/package.json, and verified Phase 3 DB tests (tests/db/setup.js, constraints.test.js, concurrency.test.js — 2/2 suites, 4/4 tests passed).

Current Phase: Phase 3 — Database (Verified & Committed); ready to start Phase 4 (Backend API / Auth / RBAC).