# Career-Ops Web Migration Plan (Full Feature Parity)

## 1. Brutal Reality Check

This is not a simple "convert Go to Node" task.

- Most core logic is already Node scripts and markdown workflows.
- Go is only the terminal dashboard (`dashboard/*`).
- The hard part is turning a local, file-based, CLI-driven system into a multi-user web product with async jobs, persistence, and observability.

## 2. Scope and Goal

Goal: ship a web app with feature parity with current Career-Ops capabilities:

- Single evaluation (auto-pipeline): JD/URL -> report + PDF + tracker update
- Scan portals and pipeline processing
- Batch processing with retries/resume
- Tracker operations (merge, dedup, normalize, verify)
- Liveness checks
- Pattern analysis
- Dashboard/UI equivalent of current TUI

## 3. Recommended Target Stack

### Backend

- Runtime: Node.js 20+
- API framework: Fastify (or NestJS if your team prefers structure over speed)
- ORM: Prisma
- Database: PostgreSQL (required for serious multi-user workflows)
- Queue: BullMQ + Redis (required for long-running jobs)
- Object storage: S3-compatible (or local MinIO in dev) for generated PDFs/reports exports
- Browser automation/PDF: Playwright Chromium in worker containers

### Frontend

- Next.js (App Router) + React + TypeScript
- State/data: TanStack Query
- Forms: React Hook Form + Zod
- UI: Tailwind + component library (shadcn/ui or equivalent)

### Infra

- Docker Compose for local (api, worker, web, postgres, redis, minio)
- Kubernetes or ECS for production

## 4. Architecture (Web Version)

1. `web` (Next.js): user-facing app  
2. `api` (Node/Fastify): auth, CRUD, orchestration endpoints  
3. `worker` (Node): executes heavy jobs (evaluation, PDF, scan, batch item)  
4. `postgres`: source of truth  
5. `redis`: queue + job state  
6. `s3/minio`: binary artifacts (PDFs), optional report snapshots  

## 5. Data Model (Required DB)

Use PostgreSQL with these core tables:

- `users`
- `workspaces`
- `workspace_members`
- `profiles` (current `config/profile.yml`)
- `portal_configs` (current `portals.yml`)
- `cv_documents` (current `cv.md`, versioned)
- `article_digests`
- `jobs` (urls/jd text/source/company/role)
- `evaluations` (A-F blocks, score, verification status, raw model output)
- `reports` (markdown body, metadata, report number)
- `pdf_outputs` (artifact path, format, checksum)
- `applications` (tracker rows + status history)
- `batch_runs`
- `batch_items`
- `pipeline_items`
- `scan_runs`
- `scan_results`
- `job_liveness_checks`
- `pattern_analyses`
- `job_events` (audit log)

Notes:

- Keep report numbering unique per workspace.
- Keep status transitions append-only in history table.
- Store current status denormalized on `applications` for quick filtering.

## 6. API Surface (v1)

### Auth and Workspace

- `POST /v1/auth/login`
- `GET /v1/me`
- `POST /v1/workspaces`
- `GET /v1/workspaces/:id`

### Profile and Config

- `GET /v1/workspaces/:id/profile`
- `PUT /v1/workspaces/:id/profile`
- `GET /v1/workspaces/:id/portals`
- `PUT /v1/workspaces/:id/portals`

### CV and Digest

- `GET /v1/workspaces/:id/cv`
- `PUT /v1/workspaces/:id/cv`
- `POST /v1/workspaces/:id/cv/versions`
- `GET /v1/workspaces/:id/article-digest`
- `PUT /v1/workspaces/:id/article-digest`

### Evaluations and Reports

- `POST /v1/workspaces/:id/evaluations` (input: URL or JD text)
- `GET /v1/workspaces/:id/evaluations/:evaluationId`
- `GET /v1/workspaces/:id/reports/:reportId`
- `POST /v1/workspaces/:id/reports/:reportId/pdf` (enqueue regenerate)
- `GET /v1/workspaces/:id/pdfs/:pdfId/download`

### Pipeline and Tracker

- `GET /v1/workspaces/:id/pipeline`
- `POST /v1/workspaces/:id/pipeline`
- `POST /v1/workspaces/:id/pipeline/process`
- `GET /v1/workspaces/:id/applications`
- `PATCH /v1/workspaces/:id/applications/:appId/status`
- `POST /v1/workspaces/:id/tracker/merge`
- `POST /v1/workspaces/:id/tracker/normalize`
- `POST /v1/workspaces/:id/tracker/dedup`
- `GET /v1/workspaces/:id/tracker/verify`

### Batch

- `POST /v1/workspaces/:id/batch-runs`
- `GET /v1/workspaces/:id/batch-runs/:runId`
- `POST /v1/workspaces/:id/batch-runs/:runId/retry-failed`
- `POST /v1/workspaces/:id/batch-runs/:runId/cancel`

### Scan and Liveness

- `POST /v1/workspaces/:id/scans`
- `GET /v1/workspaces/:id/scans/:scanId`
- `POST /v1/workspaces/:id/liveness-checks`

### Analytics

- `POST /v1/workspaces/:id/pattern-analyses`
- `GET /v1/workspaces/:id/pattern-analyses/:analysisId`

## 7. Job Queue Design

Queue names:

- `evaluation.single`
- `evaluation.batch.item`
- `pdf.generate`
- `pipeline.process`
- `scan.run`
- `tracker.merge`
- `tracker.normalize`
- `tracker.dedup`
- `liveness.check`
- `patterns.analyze`

Job state model:

- `queued`
- `running`
- `completed`
- `failed`
- `retrying`
- `cancelled`

## 8. Migration Strategy (Phased)

## Phase 0: Foundation and Contracts

- Freeze file format specs from current markdown/TSV behavior.
- Define API contracts in OpenAPI.
- Create DB schema + migrations.
- Set up monorepo structure: `apps/web`, `apps/api`, `apps/worker`, `packages/shared`.

Exit criteria:

- OpenAPI approved.
- DB migrated.
- Docker local stack booting.

## Phase 1: Wrap Existing Node Logic

- Port existing scripts into backend services without changing business logic:
  - `generate-pdf.mjs`
  - `check-liveness.mjs`
  - `merge-tracker.mjs`
  - `verify-pipeline.mjs`
  - `normalize-statuses.mjs`
  - `dedup-tracker.mjs`
  - `analyze-patterns.mjs`
- Keep behavior parity over optimization.

Exit criteria:

- CLI vs API output parity tests pass on fixture data.

## Phase 2: Evaluation and Batch Orchestration

- Implement single evaluation orchestration.
- Implement batch runner as queue-driven workflow.
- Replace `batch-state.tsv` with DB-backed run/item state.
- Preserve retry and resumability semantics.

Exit criteria:

- Batch run with N workers, retries, and status visibility works end-to-end.

## Phase 3: Frontend MVP

- Build web dashboard parity with Go TUI:
  - filter tabs
  - sort modes
  - grouped/flat view
  - report viewer
  - inline status update
- Build pages for profile, portals, CV, pipeline, batch, scans.

Exit criteria:

- A user can run full flow without terminal.

## Phase 4: Hardening

- RBAC/workspace isolation.
- Observability: logs, metrics, traces.
- Rate limits and provider error handling.
- Backups and restore drills.
- E2E tests and load tests.

Exit criteria:

- Production readiness checklist signed off.

## 9. Frontend Pages (Minimum)

- `/dashboard`
- `/applications`
- `/pipeline`
- `/evaluations/new`
- `/evaluations/:id`
- `/reports/:id`
- `/batch-runs`
- `/batch-runs/:id`
- `/scans`
- `/settings/profile`
- `/settings/portals`
- `/settings/cv`

## 10. Mapping Existing Code to New Services

- `generate-pdf.mjs` -> `pdfService`
- `check-liveness.mjs` -> `livenessService`
- `merge-tracker.mjs` -> `trackerMergeService`
- `normalize-statuses.mjs` -> `statusNormalizationService`
- `dedup-tracker.mjs` -> `trackerDedupService`
- `verify-pipeline.mjs` -> `pipelineHealthService`
- `analyze-patterns.mjs` -> `patternAnalysisService`
- `batch/batch-runner.sh` -> `batchOrchestrator` (BullMQ)
- `dashboard/internal/*` -> frontend React pages/components

## 11. Testing Strategy

- Unit tests for normalization/parsing/scoring utilities.
- Contract tests for API schemas.
- Parity tests against saved fixtures from current CLI outputs.
- Worker integration tests with real Redis/Postgres in CI.
- Frontend E2E with Playwright.

## 12. Risks and Decisions

- Biggest risk: relying on local CLI assumptions in a server environment.
- Biggest product risk: long-running AI jobs without robust queue/timeout/retry policy.
- Biggest architecture risk: attempting feature parity without DB/queue.

Decisions you should lock early:

1. Auth provider (Clerk/Auth0/custom).
2. Single-tenant vs multi-tenant.
3. AI execution model:
   - Keep CLI-based workers initially, or
   - Move directly to API-native providers.
4. Storage strategy for artifacts and markdown snapshots.

## 13. Suggested Delivery Plan

- Sprint 1: foundation + DB + API contracts
- Sprint 2: script wrapping + tracker APIs
- Sprint 3: evaluation + PDF + liveness APIs
- Sprint 4: batch + scan orchestration
- Sprint 5: frontend parity pages
- Sprint 6: hardening + production rollout

## 14. Definition of Done (True Feature Parity)

All current capabilities are usable from web UI and API, with no required terminal steps:

- evaluate
- scan
- pipeline process
- pdf generate
- batch run and retry
- tracker merge/normalize/dedup/verify
- liveness check
- pattern analysis
- dashboard-level visibility and status editing

