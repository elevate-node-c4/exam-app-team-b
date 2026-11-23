# Team B — Code Review Feedback (Project 1: Online Exam Platform)

**Repository:** `elevate-node-c4/exam-app-team-b` (`main`)
**Repository Naming Check:** ✅ **Pass** — `exam-app-team-b` follows the lowercase `kebab-case` `<app-name>-team-b` standard.
**Codebase Scope Reviewed:** 73 backend TypeScript files under `backend/src/` (61 production files, 12 `*.spec.ts` files), `backend/requests/`, `backend/package.json`, `backend/tsconfig.json`, `backend/jest.config.js`, `backend/.env.example`, root `README.md` *(a `frontend/` React+Vite app is also present; excluded from backend requirements scoring)*
**Verification Executed:**
- `npm run type-check` (`tsc --noEmit`): **PASS** (0 errors)
- `npm test` (`jest`): **PASS** — 12 suites passed, 115 tests passed *(after rebuilding native `bcrypt` binary)*

**Standards Applied:** [`clean-code.md`](../../docs/standards/clean-code.md) (`CC-###`) · [`typescript.md`](../../docs/standards/typescript.md) (`TS-###`) · [`testing-jest.md`](../../docs/standards/testing-jest.md) (`JT-###`) · [`restful-api.md`](../../docs/standards/restful-api.md) (`RS-###`) · [`modular-structure.md`](../../docs/standards/modular-structure.md) (`MA-###`) · [Project 1 Requirements](../../docs/project-1-online-exam/requirements.md)

---

## 1. Executive Summary

Team B built a solid backend core and delivered **4 of the 5 domain modules** cleanly (`auth`, `quiz`, `attempt`, `dashboard`), including strong cryptography and timing-attack defenses in `auth`, an accurate atomic `attempt` engine with `ScoreCalculator`, MongoDB aggregation pipelines in `dashboard`, and a working self-healing `WorkerManager` + `perf_hooks` event-loop monitor.

However, the submission has **3 Critical**, **12 Major**, and **9 Minor** findings — led by one **major functional gap**:
1. **Entire `question` module & streaming I/O missing (`BR-08`, `BR-20`):** `backend/src/modules/question/` contains only a 50-line scaffold `question.model.ts` (0 endpoints, 0 validation, 0 NDJSON import, 0 streaming export), and `attempt` has no `attempts/export` stream endpoint.
2. **Architectural & cross-module boundary violations:** `common/middlewares/auth-jwt.ts` imports upward from `modules/auth/` (`MA-502`), `quiz.repository.ts` writes directly to `DiplomaModel` (`MA-401`) and imports sibling models (`MA-201`), `diploma` skips the repository layer entirely (`CC-202`), mounts admin routes under `/api/v1/diplomas` instead of `/api/v1/admin/diplomas` (`RS-602`), and ships with **0 unit tests** (`JT-701`).
3. **Documentation & integration verification gaps:** Root `README.md` is a raw copy of the requirements brief + AI middleware prose rather than an engineer setup/API guide, API request examples cover only part of `auth` and `dashboard`, and there are **0 `supertest` HTTP boundary integration tests** (`JT-707`).

### Scorecard

| Dimension | Verdict | Highlights |
| --- | :---: | --- |
| **Type Safety & Compiler Strictness** | **Good** | `strict`, `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`, `noUnusedParameters` enabled; `req.body` untyped in `quiz.controller.ts` (`TS-104`) and `deletedAt` mismatch in `diploma.model.ts` (`TS-502`). |
| **Architecture & Modular Structure** | **Needs Work** | Clean DI in `dashboard`/`auth`, but `MA-502` (`common/auth-jwt` -> `modules/auth`), `MA-401` (`quiz` -> `DiplomaModel`), `MA-201` cross-model imports, and `diploma` skipping repository (`CC-202`). |
| **REST, Validation & Security** | **Good** | `helmet`, `cors`, rate limiters, `100kb` JSON limit, `timingSafeEqual`, `tokenVersion`; `diploma` admin prefix mismatch, unescaped `$regex` (`500` crash), raw Mongoose docs leaked (`CC-801`). |
| **Runtime, Streams & Workers** | **Partial** | Session 1 (`perf_hooks`, async crypto, graceful shutdown) & Worker (`BR-21`) ✅; Session 2 NDJSON streaming import & `pipeline`/`gzip`/`AbortController` exports (`BR-20`) ❌ completely absent. |
| **Testing & Coverage** | **Needs Work** | 115 passing unit tests across `auth`, `quiz`, `attempt`, `dashboard`, `health`, `workers`, **but** `diploma` has 0 tests, `question` is missing, and 0 `supertest` integration specs (`JT-707`). |
| **Team Deliverables (7 Active Items)** | **22.0 / 35.0 (62.9%)** | Missing Question module, weak `README.md` & API docs, `diploma` layering/error gaps. *(Demo, Deployment & Docker dropped for Project 1.)* |

---

## 2. Repository Naming & Team Deliverables Audit (Max 35.0 Points)

> **Project 1 Grading Policy:** `Project Demo`, `Deployment`, and `Docker Setup` are dropped for this milestone; their weight is redistributed evenly across the **7 active deliverable items (5.0 points each = 35.0 Max)**.

| # | Deliverable Item | Score / Max | Status | Evidence & Audit Notes |
| :---: | --- | :---: | :---: | --- |
| 1 | **GitHub Repository & Naming** | **4.0 / 5.0** | ✅ | Repository name `exam-app-team-b` complies with `<app-name>-team-b`; clean `.gitignore` without `node_modules`/`.env`/`dist`; **-1.0** for inconsistent branch names (`Abdulrahim`, `Momen_Enginner_1_...`), unmerged/dangling remote branches, and 0 commits from the `question` owner. |
| 2 | **README File** | **2.0 / 5.0** | ❌ | Root `README.md` is a copied requirements brief with unedited AI/middleware commentary (`## Middlewares Explained`, `> when we hit this section...`) and broken `../standards/README.md` link; missing Quick Start, Prerequisites, Env table, Scripts, Testing guide, and Troubleshooting. |
| 3 | **Environment Example** | **4.5 / 5.0** | ✅ | `backend/.env.example` cleanly documents 14 required variables with safe placeholders; **-0.5** for omitting optional `SMTP_HOST`, `SMTP_PORT`, and `SMTP_SECURE` parsed in `env.ts`. |
| 4 | **API Documentation** | **2.0 / 5.0** | ❌ | Only `backend/requests/auth.http` (missing OTP routes) and `backend/requests/dashboard.http` exist; no Swagger/Postman/docs for `diploma`, `quiz`, `attempt`, or `question`, and `README.md` endpoint table disagrees with implemented routes (`diploma` admin prefix, `otp` vs `code`). |
| 5 | **Basic Error Handling** | **3.5 / 5.0** | ⚠️ | Good `AppError` hierarchy (`app-error.ts`) and `globalErrorHandler` (`global-error-handler.ts`) with stack gating and JSON 404; **-1.5** because `11000`/`CastError` are unhandled in `globalErrorHandler`, `diploma` leaks `11000` (`500`), throws `400` instead of `409`, and has `"DIPLoma_NOT_FOUND"` typo. |
| 6 | **Database Schema** | **3.0 / 5.0** | ⚠️ | Good compound indexes on `auth`, `quiz`, and `attempt`; **-2.0** for `diploma.model.ts` non-partial unique index + `deletedAt` type mismatch, `seed-quiz.ts` seeding a published 0-question quiz (`BR-07`), and unused `question.model.ts`. |
| 7 | **Project Demo** | *Dropped* | — | Dropped for Project 1 (weight redistributed to the 7 active items). |
| 8 | **Code Organization** | **3.0 / 5.0** | ⚠️ | Vertical slicing under `backend/src/modules/` + DI in `dashboard`; **-2.0** for missing `question` module, `MA-502` (`common/auth-jwt` -> `modules/auth`), `MA-401` (`quiz` -> `DiplomaModel`), `diploma` skipping repository (`CC-202`), duplicate `mongoose-paginate` deps, and no lint/boundary checks. |
| 9 | **Deployment** | *Dropped* | — | Dropped for Project 1 (weight redistributed to the 7 active items). |
| 10 | **Docker Setup** | *Dropped* | — | Dropped for Project 1 (weight redistributed to the 7 active items). |
| | **Total Deliverables** | **22.0 / 35.0** | **62.9%** | — |

---

## 3. Requirements Coverage Matrix (`BR-01`–`BR-22` & Runtime Specs)

| Rule / Module | Status | Evidence (`file:line`) | Verification Notes |
| --- | :---: | --- | --- |
| **BR-01** Boot-Time Env Validation | ✅ | `backend/src/config/env.ts:44-92` | Zod `safeParse` validates all required env vars and exits `1` on startup errors. |
| **BR-02** Password Storage & Confirmation | ✅ | `auth.dto.ts:20-33,60-67,105-117`, `auth.model.ts:32`, `auth.service.ts:95,105,259` | `confirmPassword`, async `bcrypt.hash(..., 10)`, `select: false`, `toUserResponseDto`, server-forced `role: "student"`. |
| **BR-03** Non-Enumerating OTP Recovery | ✅ | `auth.service.ts:58-72,164-201`, `auth.model.ts:37-41` | Async `crypto.randomInt`, SHA-256 hash, 10m TTL, resend cooldown, uniform `200 OK`. |
| **BR-04** Two-Step Reset Verification | ✅ | `auth.service.ts:74-81,203-263`, `auth.repository.ts:215-233` | `crypto.timingSafeEqual`, max 5 attempts (`429`), blocks reset until verified, bumps `tokenVersion`. *(Minor: DTO field `otp` vs spec `code`.)* |
| **BR-05** Strict RBAC & Ownership | ✅ | `auth-jwt.ts:37-76`, `require-role.ts:5-19`, `attempt.repository.ts:110-125` | JWT + `tokenVersion` check, `requireRole("admin")`, `{ _id, studentId }` attempt scoping. |
| **BR-06** Two-Level Catalog Integrity | ⚠️ | `quiz.service.ts:15-22,102-150`, `diploma.service.ts:48-59`, `quiz.repository.ts:16-18` | `quiz` validates diploma & archives when attempts exist; **gaps:** `diploma` deletes non-empty diplomas without `409` & leaves `isActive: true`, `quiz.repository` omits `deletedAt: null`, `attempt.repository` omits `isArchived: false`. |
| **BR-07** Quiz Publishability Guard | ✅ | `quiz.service.ts:66-78`, `attempt.service.ts:21-35` | Blocks publishing/starting when `questionsCount < 1` or `durationMinutes < 1`. *(Note: `seed-quiz.ts:39-41` seeds an invalid published empty quiz.)* |
| **BR-08** Question Style & Answer Key | ❌ | `backend/src/modules/question/question.model.ts:1-50` | **Missing:** Only scaffold model exists; no Zod validation, CRUD routes, or quiz counter sync. |
| **BR-09** Attempt Snapshot Isolation | ✅ | `attempt.model.ts:15-22,108`, `attempt.service.ts:38-67` | Snapshots full questions, options, `correctOptionIds`, `points`, and quiz metadata on start. |
| **BR-10** Zero Answer-Key Leakage | ✅ | `attempt.service.ts:76-78,230-235` | Strips `correctOptionIds` in `startAttempt`; blocks `/review` with `403 ATTEMPT_NOT_SUBMITTED` while `IN_PROGRESS`. |
| **BR-11** Server Timer & 10s Grace | ✅ | `attempt.service.ts:55-58,109-129` | Computes server `expiresAt`; `<= expiresAt + 10_000` graded; past grace persists `EXPIRED` (`0` score) & returns `400 ATTEMPT_EXPIRED`. |
| **BR-12** Atomic Double-Submit Guard | ✅ | `attempt.repository.ts:132-182`, `attempt.service.ts:118-123,197-202` | Conditional `findOneAndUpdate({ _id, studentId, status: "IN_PROGRESS" })`; concurrent submit receives `409 ATTEMPT_ALREADY_SUBMITTED`. |
| **BR-13** Exact-Set Weighted Scoring | ✅ | `score-calculator.ts:15-65`, `attempt.service.ts:132-166` | Deduplicates selected IDs, validates snapshot options, exact set equality, zero partial credit. |
| **BR-14** Full-Quiz Denominator | ✅ | `score-calculator.ts:33-59` | Sums all snapshot `points`; omitted questions score `0` and remain in denominator. |
| **BR-15** Pass/Fail Threshold | ✅ | `score-calculator.ts:61-63`, `quiz.model.ts:55` | `scorePercentage >= passingScorePercentage` (default `50`), server-only. |
| **BR-16** Fastest Time Passed-Only | ✅ | `dashboard.queries.ts:5-26`, `dashboard.service.ts:38-43` | `$min: { $cond: ["$passed", "$timeSpentSeconds", null] }` on `SUBMITTED` attempts; returns `null` when 0 passed. |
| **BR-17** DB-Side Aggregation | ✅ | `dashboard.repository.ts:54-64`, `dashboard.queries.ts:5-26` | MongoDB `QuizAttemptModel.aggregate(...)` pipeline. |
| **BR-18** Clamped Completion Time | ✅ | `attempt.service.ts:169-178` | Clamped to `[0, durationMinutes * 60]`. |
| **BR-19** Non-Blocking Runtime & Health | ✅ | `event-loop-monitor.ts:1-48`, `health.controller.ts:6-16`, `server.ts:16-77` | `monitorEventLoopDelay`, zero `*Sync`, graceful `SIGINT`/`SIGTERM` shutdown. *(Health always returns `200`; no `503` readiness check.)* |
| **BR-20** Bounded-Memory Streaming I/O | ❌ | `backend/src/modules/question/`, `attempt.routes.ts` | **Missing:** `questions/import` (NDJSON `readline`), `questions/export`, and `attempts/export` (`pipeline` + `createGzip` + `AbortController`) are completely absent. |
| **BR-21** Self-Healing Worker Thread | ✅ | `worker-manager.ts:27-193`, `analytics-worker.manager.ts:6-21`, `analytics.worker.ts:1-34` | Long-lived worker initialized in `server.ts:56`, `requestId` correlation, timeout, `.on("error")`/`.on("exit")` single respawn. |
| **BR-22** Prefix, Validation & Envelopes | ⚠️ | `app.ts:31-42`, `validate-request.ts:24-74`, `diploma.route.ts:32-59` | `/api/v1`, Zod, envelopes work across `auth`/`quiz`/`attempt`/`dashboard`, **but** `diploma` mounts admin routes under `/api/v1/diplomas` instead of `/api/v1/admin/diplomas` and returns bare string on delete. |

---

## 4. Categorized Findings & Actionable Fixes

### Critical Findings

**CRIT-1 — `backend/src/modules/question/question.model.ts:1` — `JT-701` / `BR-08` / `BR-20` (critical): Entire `question` module and all Session 2 streaming endpoints are unimplemented.**
```text
// Offending State (backend/src/modules/question/)
question.model.ts   # Only 50-line scaffold model exists; 0 DTOs, 0 repo, 0 service, 0 controller, 0 routes, 0 specs
// Missing endpoints:
//   POST   /api/v1/admin/quizzes/:quizId/questions
//   PATCH  / DELETE /api/v1/admin/questions/:questionId
//   POST   /api/v1/admin/quizzes/:quizId/questions/import   (NDJSON streaming import)
//   GET    /api/v1/admin/quizzes/:quizId/questions/export   (pipeline + gzip + AbortController)
//   GET    /api/v1/admin/quizzes/:quizId/attempts/export    (pipeline + gzip + AbortController)
```
- **Why it is dangerous:** Quizzes cannot be populated with questions through the API, `BR-08` (`"single"`/`"multi"` key validation + quiz counter sync) is missing, and the entire Session 2 streaming requirement (`BR-20`) is absent.
- **Fix:** Implement `question.{validation,dto,repository,service,streams,controller,routes}.ts` + `.spec.ts` (including `readline` NDJSON batch import, `pipeline` + `createGzip` + `AbortController` export, and quiz counter synchronization), plus `attempts/export` in `attempt`.

---

**CRIT-2 — `backend/src/common/middlewares/auth-jwt.ts:5,8` (also `require-role.ts:2`, `common/types/express.d.ts:1`) — `MA-502` (critical): `common/` layer imports upward from `modules/auth/`.**
```ts
// Offending Code (backend/src/common/middlewares/auth-jwt.ts:5,8)
import { ROLES } from "../../modules/auth/auth.model";
import { authRepository } from "../../modules/auth/auth.repository";
```
- **Why it is dangerous:** Shared middleware depends directly on a feature module's concrete Mongoose repository and model, inverting the dependency rule and creating circular module coupling.
- **Fix:** Move `ROLES`/`Role` and a narrow `AuthSessionVerifier` port interface into `src/common/types/auth.types.ts`, convert `authJwt` into `createAuthJwt(verifier: AuthSessionVerifier)`, and inject `authRepository` in `src/app.ts`:
```ts
// backend/src/common/types/auth.types.ts
export const ROLES = ["student", "admin"] as const;
export type Role = (typeof ROLES)[number];
export interface AuthSessionVerifier {
  findById(id: string): Promise<{ id: string; role: Role; tokenVersion: number } | null>;
}
```

---

**CRIT-3 — `backend/src/modules/quiz/quiz.repository.ts:3-5,19-24` — `MA-401` (critical) + `MA-201` + `CC-204`: `QuizRepository` directly writes `DiplomaModel` and imports sibling Mongoose models.**
```ts
// Offending Code (backend/src/modules/quiz/quiz.repository.ts:3-5,19-24)
import { DiplomaModel } from "../diploma/diploma.model";
import { QuizAttemptModel } from "../attempt/attempt.model";
import { QuestionModel } from "../question/question.model";

async incrementDiplomaQuizzesCount(diplomaId: Types.ObjectId, value: number) {
  return DiplomaModel.updateOne({ _id: diplomaId }, { $inc: { quizzesCount: value } });
}
```
- **Why it is dangerous:** `quiz` mutates `diplomas` directly while bypassing `diploma`'s soft-delete guards (`findActiveDiploma` at line 17 omits `deletedAt: null`), and couples `quiz` to internal schemas of three sibling modules.
- **Fix:** Expose narrow public facades from `diploma`, `attempt`, and `question` (`diplomaFacade.findActiveById`, `diplomaFacade.adjustQuizzesCount`, `attemptFacade.hasAttemptsForQuiz`, `questionFacade.deleteByQuizId`) and inject them into `QuizService`.

---

### Major Findings

**MAJ-1 — `backend/src/modules/diploma/diploma.service.ts:44-59` (and `quiz.repository.ts:16-18`) — `CC-805` / `TS-401` (major): Broken `BR-06` soft-delete integrity and unchecked `null` updates.**
```ts
// Offending Code (backend/src/modules/diploma/diploma.service.ts:44-59)
async update({ id }: IdParamDTO, updateData: UpdateDiplomaDTO) {
  return DiplomaModel.findByIdAndUpdate(id, updateData, { new: true });
}
async delete({ id }: IdParamDTO) {
  const diploma = await DiplomaModel.findOne({ _id: id, deletedAt: null });
  if (!diploma) throw new AppError("Diploma not found or already deleted", 404, "DIPLOMA_NOT_FOUND");
  return DiplomaModel.findByIdAndUpdate(id, { deletedAt: new Date() }, { new: true });
}
```
- **Why it is dangerous:** Deleting a non-empty diploma is never blocked (`409`), `isActive` remains `true` after soft-delete so `quiz.repository` still allows creating quizzes under a deleted diploma, and `update` silently modifies deleted records or returns `null` (`200 OK`).
- **Fix:** Reject deletion with `409 ConflictError` when active quizzes exist, set `{ deletedAt: new Date(), isActive: false }` on delete, filter `{ _id: id, deletedAt: null }` in `update` (throw `NotFoundError` if missing), and add `deletedAt: null` to `quiz.repository.ts:17`.

**MAJ-2 — `backend/src/modules/diploma/diploma.route.ts:31-59` & `backend/src/app.ts:38` — `RS-602` / `RS-006` (major): Admin diploma routes mounted under `/api/v1/diplomas` instead of `/api/v1/admin/diplomas`.**
- **Why it is dangerous:** Breaks the canonical `/api/v1/admin/diplomas` API contract documented in `README.md` and `requirements.md` §5B, leaving admin endpoints inconsistent across modules.
- **Fix:** Mount admin diploma CRUD under `/admin/diplomas` (matching `quiz.routes.ts` and `dashboard.routes.ts`) while keeping `GET /diplomas` and `GET /diplomas/:diplomaId` for read access.

**MAJ-3 — `backend/src/modules/diploma/diploma.service.ts:1-60` — `CC-202` (major): `DiplomaService` queries `DiplomaModel` directly with no repository layer.**
- **Why it is dangerous:** Couples business logic to Mongoose and prevents unit-testing `DiplomaService` without a live database.
- **Fix:** Create `diploma.repository.ts` (`DiplomaRepository` interface + `MongooseDiplomaRepository`) and inject it via `DiplomaService`'s constructor.

**MAJ-4 — `backend/src/modules/diploma/diploma.controller.ts:8-58` — `CC-201` / `CC-801` / `RS-404` (major): Controller builds MongoDB `$regex` filter/pagination options and returns raw Mongoose documents.**
```ts
// Offending Code (backend/src/modules/diploma/diploma.controller.ts:10-12,35)
const filter = search ? { title: { $regex: search, $options: "i" } } : {};
const options: PaginateOptions = { page: Number(page), limit: Number(limit), sort: { createdAt: -1 } };
const result = await diplomaService.getAll(filter, options);
```
- **Why it is dangerous:** Leaks Mongo query syntax into the HTTP controller, crashes with `500` on regex metacharacters (`?search=C++`), and exposes raw Mongoose documents (`__v`, `deletedAt`) to clients.
- **Fix:** Pass `{ page, limit, search }` to `diplomaService.getAll`, escape regex characters inside `diploma.repository.ts`, and map responses with `toDiplomaResponseDto`.

**MAJ-5 — `backend/src/modules/quiz/quiz.repository.ts:51-56` — `RS-203` (major): Unescaped user `search` parameter passed directly to MongoDB `$regex`.**
- **Why it is dangerous:** Query strings such as `?search=C++` or `?search=[` throw an unhandled Mongo regex `SyntaxError` (`500 INTERNAL_ERROR`).
- **Fix:** Escape metacharacters: `const safe = filter.search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");`.

**MAJ-6 — `backend/src/modules/diploma/diploma.model.ts:10,22,30` (`diploma.service.ts:32-46`) — `RS-203` / `TS-502` (major): Non-partial unique index + uncaught `E11000` crashes with `500`; `deletedAt` schema/interface mismatch.**
- **Why it is dangerous:** Re-creating a soft-deleted diploma or updating to a taken title throws `E11000` (`500`), `create` throws `400` instead of `409`, and `deletedAt?: Date` disagrees with `default: null`.
- **Fix:** Add `partialFilterExpression: { deletedAt: null }` on `{ title: 1 }`, type `deletedAt: Date | null`, and translate `E11000` to `ConflictError`.

**MAJ-7 — `backend/src/modules/quiz/quiz.service.ts:11-150` — `CC-801` / `CC-504` / `CC-208` / `CC-101` (major): `QuizService` leaks raw Mongoose documents, lacks transactional/compensated counter writes, lacks constructor DI, and has 50-line methods.**
- **Fix:** Map returned records through `toQuizResponseDto`, accept `QuizRepository` via `constructor`, wrap create/delete + `quizzesCount` updates in a transaction or compensating rollback, and split `updateQuiz`/`deleteQuiz` helpers.

**MAJ-8 — `backend/src/modules/attempt/attempt.repository.ts:2-3,12-69` & `attempt.service.ts:11,83-215` — `MA-201` / `TS-304` / `CC-208` / `CC-101` (major): `AttemptRepository` imports sibling models, leaks Mongoose document types on its interface, omits `isArchived: false`, and `AttemptService` lacks constructor DI with a 133-line `submitAttempt`.**
- **Fix:** Return plain domain records from `AttemptRepository`, read quiz/questions via module facades, filter `isArchived: false` on `findPublishedQuizById`, inject `AttemptRepository` via `constructor`, split `submitAttempt`, and reuse `areSetsEqual` in `getAttemptReview` (`CC-301`).

**MAJ-9 — `backend/src/modules/dashboard/dashboard.repository.ts:3-5` — `MA-201` (major): `DashboardRepository` imports internal Mongoose models from `auth`, `attempt`, and `quiz`.**
- **Fix:** Inject read-query facades/ports from `auth`, `attempt`, and `quiz` instead of importing their internal `*.model.ts` files directly.

**MAJ-10 — `backend/src/modules/diploma/diploma.service.ts:1` — `JT-701` (major): Zero unit tests for `diploma` module.**
- **Fix:** After introducing `DiplomaRepository`, add `diploma.service.spec.ts` covering CRUD, pagination, duplicate title `409`, missing/deleted `404`, and non-empty delete `409`.

**MAJ-11 — `backend/package.json:13` — `JT-707` (major): Zero `supertest` HTTP boundary integration tests.**
- **Why it is dangerous:** Route prefix mismatches (`/api/v1/diplomas` vs `/api/v1/admin/diplomas`), Express middleware order, Zod validations, and error envelopes are never verified end-to-end.
- **Fix:** Add `tests/*.e2e-spec.ts` using `supertest(createApp())` + `mongodb-memory-server`.

**MAJ-12 — `backend/src/modules/quiz/quiz.controller.ts:20,36` — `TS-104` (major): Untyped `req.body` (`any`) forwarded straight into `quizService`.**
- **Fix:** Annotate `const body = req.body as CreateQuizDto;` / `UpdateQuizDto` (or type `Request<Params, unknown, CreateQuizDto>`).

---

### Minor Findings

- **MIN-1 — `backend/src/modules/diploma/diploma.route.ts:1` (`diploma.service.ts:2-5,25`, `diploma.controller.ts:63`) — `CC-006` / `TS-602` / `RS-406` (minor):** Singular `.route.ts` filename vs `*.routes.ts`, `.js` relative import extensions under `"module": "CommonJS"`, `"DIPLoma_NOT_FOUND"` typo, and bare string response on delete. **Fix:** Standardize filename/imports, fix error code casing, and wrap delete message in `{ message: "..." }`.
- **MIN-2 — `backend/src/modules/quiz/test/quiz.service.spec.ts:1,37` — `JT-101` / `TS-101` (minor):** Specs nested under `test/` instead of co-located in `src/modules/quiz/`, and `makeQuiz(overrides: Record<string, any> = {})` uses `any`. **Fix:** Co-locate specs and type `Partial<QuizDocument>`.
- **MIN-3 — `backend/src/modules/auth/auth.rate.limiter.ts:6-86` — `CC-301` (minor):** Five copy-pasted rate-limiter blocks. **Fix:** Extract `createAuthRateLimiter(max, message)`.
- **MIN-4 — `backend/src/modules/attempt/utils/score-calculator.ts:67-100` (`app-error.ts:21-22,50-54`, `global-error-handler.ts:20,75`, `api.types.ts:1-17`, `pagination.ts:13-28`, `dashboard.model.ts:24`) — `CC-601` / `CC-604` (minor):** Commented-out code, `"I don't know what is this"` AI comments, unused `ExpiredAttempt`, `api.types.ts`, `parsePagination`, and `diplomasPreview`. **Fix:** Remove dead code and noise comments.
- **MIN-5 — `backend/package.json:27-28,34,43` — `TS-506` / `MA-304` (minor):** Duplicate `mongoose-paginate` alongside `mongoose-paginate-v2`, unused `ts-node` alongside `tsx`, and missing ESLint/Prettier/`madge --circular` scripts. **Fix:** Prune unused deps and add `lint` + `arch:check`.
- **MIN-6 — `backend/src/scripts/seed-quiz.ts:39-41` — `CC-805` (minor):** Seeds a published quiz with `questionsCount: 0, totalPoints: 0` (`BR-07` violation). **Fix:** Seed `isPublished: false` or attach seeded questions.
- **MIN-7 — `backend/src/common/telemetry/health.controller.ts:6-16` — `RS-605` (minor):** Always returns `200` even when `dbStatus === "disconnected"`. **Fix:** Add `/api/v1/health/ready` returning `503` when DB is disconnected.
- **MIN-8 — `backend/src/modules/quiz/quiz.service.ts:62,72,76,213` — `RS-402` / `CC-301` (minor):** Missing specific error codes on conflict/bad-request throws and duplicated `totalPages` math instead of `buildPaginationMeta`. **Fix:** Pass explicit error codes and call `buildPaginationMeta`.
- **MIN-9 — `backend/src/modules/auth/auth.dto.ts:47-55` — `RS-602` / `JT-701` (minor):** `verify-reset-code` reads `otp` vs spec `code`; `auth` and `attempt` lack `*.controller.spec.ts` and `startAttempt` error-path tests (`JT-703`). **Fix:** Align/document `otp` vs `code` and add controller + error-branch specs.

---

## 5. Strengths & Priority Action Plan

### Commendable Engineering Practices
- **Auth & Security (`backend/src/modules/auth/`):** Strict Zod DTOs (`confirmPassword`, `role` stripped server-side), async `bcrypt`, `crypto.randomInt` + SHA-256 OTP, `timingSafeEqual`, dummy-hash login timing-attack mitigation, 5-attempt lockout, `tokenVersion` revocation, `helmet`/`cors`/rate limiters, and `100kb` payload limits.
- **Dashboard & Worker Resilience (`backend/src/modules/dashboard/`, `backend/src/common/workers/`):** Clean constructor DI (`DashboardService`), pure MongoDB aggregation pipelines (`BR-16`, `BR-17`), `monitorEventLoopDelay`, and a clean long-lived self-healing `WorkerManager` (`BR-21`).
- **Attempt & Scoring Engine (`backend/src/modules/attempt/`):** Accurate question snapshot isolation, zero answer-key leak, 10s grace window, atomic `findOneAndUpdate` double-submit guard (`BR-12`), exact-set weighted `ScoreCalculator` (`BR-13`–`BR-15`), and `Promise.allSettled` concurrency tests.

### Priority Fix Order
1. **Build `src/modules/question/` + Streaming I/O (`BR-08`, `BR-20`):** Implement Question CRUD, single/multi key validation, quiz counter sync, NDJSON `readline` import, and `pipeline` + `createGzip` + `AbortController` exports for questions and attempts.
2. **Fix `diploma` Layering, Routes & Tests:** Add `diploma.repository.ts`, move admin routes to `/api/v1/admin/diplomas`, fix `BR-06` soft-delete (`409` on non-empty, `isActive: false`, partial unique index), escape `$regex`, map DTOs, and add `diploma.service.spec.ts`.
3. **Decouple Boundaries (`MA-502`, `MA-401`, `MA-201`):** Invert `common/middlewares/auth-jwt.ts` -> `modules/auth/` via a port, replace `quiz`/`attempt`/`dashboard` direct sibling model writes/imports with narrow facades, and wrap quiz/diploma counter updates in transactions.
4. **Replace `README.md`, Add API Docs & Integration Tests:** Write an engineer-facing `README.md` (`docs/readme-guide.md`), document all endpoints (`RS-602`), and add `supertest` HTTP boundary specs (`JT-707`).
