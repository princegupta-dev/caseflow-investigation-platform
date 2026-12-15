# Interview Coach — Master Learning State

**Last updated:** 2026-12-15  
**Project:** CaseFlow — Investigation & Intelligence Management Platform  
**Repository:** https://github.com/princegupta-dev/caseflow-investigation-platform  
**Local path:** `~/Projects/caseflow-investigation-platform`

> Evidence policy: explanation is not mastery. Distinguish concepts discussed, answers independently given, code actually written, commands actually run, and work still unverified.

## 1. SESSION SUMMARY

### Topics covered
- Relational database foundations: keys, functional dependencies, normalization (1NF, 2NF, 3NF, BCNF), and anomalies.
- Docker on macOS using Colima; Docker CLI, Engine, Compose, images, containers, volumes, port mapping, health checks.
- PostgreSQL 17.12 setup, `psql`, database/schema/table hierarchy.
- RBAC design: users, roles, user-role assignments, permissions, role-permission assignments.
- Role revocation and audit history; soft deletion vs explicit revocation metadata.
- PostgreSQL partial unique indexes.
- Authentication vs authorization; JWT and stale claims.
- Redis permission-cache staleness, permission versioning, invalidation, transactional outbox.
- TOCTOU race conditions and PostgreSQL row locking.
- UUID vs BIGINT primary-key choice was introduced but not answered.

### Important concepts explained
- Docker CLI was installed, but the Docker daemon was unavailable because Colima was stopped. `colima start` restored it.
- `docker run --rm hello-world` verified the client → daemon → container flow.
- Image = packaged template; container = running instance; named volume = persistent storage; port mapping exposes a container service to the host.
- PostgreSQL `\l`, `\dt`, and `\q` are `psql` meta-commands, not SQL.
- PostgreSQL hierarchy: server → database → schema → table → rows and columns.
- A valid JWT does not guarantee that its permissions remain current after a role revocation.
- Redis TTL alone can leave revoked permissions active until expiration.
- A permission version must be compared against current authoritative state (or a reliably maintained version cache); a version claim in a JWT cannot detect its own staleness.
- Transactional outbox can make revocation-event publication reliable after a database commit.
- A database lock can coordinate a sensitive database operation with revocation, but it does not invalidate JWTs or Redis caches.
- Do not hold a DB transaction open while streaming a large file. Define the authorization boundary before download; cancellation of an already-running stream is a separate requirement.

### Practical exercises completed
- Started Colima and verified Docker with `docker info`.
- Ran `docker run --rm hello-world` successfully.
- Created `infrastructure/docker/.env`.
- Verified `.env` is ignored by Git using `git check-ignore`.
- Created `infrastructure/docker/docker-compose.yml`.
- Started PostgreSQL through Docker Compose.
- Verified `caseflow-postgres` was healthy using `docker ps` and `docker inspect`.
- Connected with `docker exec -it caseflow-postgres psql -U caseflow_user -d caseflow`.
- Successfully ran `SELECT version()`, `SELECT current_database()`, `SELECT current_user`, `SELECT NOW()`, `\l`, and `\dt`.
- `\dt` showed no application tables, as expected.

### Earlier progress preserved
- GitHub repo created and public: https://github.com/princegupta-dev/caseflow-investigation-platform
- Monorepo foundation reportedly committed as `d368c9a chore: establish monorepo foundation`.
- Folders: `apps/web`, `apps/api`, `apps/stream-processor`, `packages/contracts`, `packages/shared`, `infrastructure/docker`, `infrastructure/kubernetes`, `infrastructure/scripts`, `docs/architecture`.
- React/Vite TypeScript app created under `apps/web` (user-reported complete).
- NestJS app created under `apps/api` (user-reported complete).
- Shared `@caseflow/contracts` package built and workspace imports configured (user-reported complete).
- `InvestigationSummary` contract exists; API sample endpoints reported: `GET /` and `GET /cases/sample`.
- React was still using hardcoded sample data at last known state; live API integration not confirmed.
- Project intended Node 24 (`>=24 <25`); a previous terminal showed Node 22.23.5. Current version not rechecked.
- Milestone 4 (NestJS + shared contracts) was previously confirmed by the user, but not re-verified in this session.

### Earlier domain design preserved
- Investigation lifecycle: `OPEN → IN_PROGRESS → UNDER_REVIEW → CLOSED`; rejection returns to `IN_PROGRESS`; reopening is a `CASE_REOPENED` event/transition from `CLOSED` to `IN_PROGRESS`, not necessarily a new `REOPENED` state.
- Current status update and status-history insert should be atomic.
- Concurrent state transitions: pessimistic locking (`SELECT ... FOR UPDATE`) with state re-check; a conflicting transition can return HTTP 409. Optimistic alternative: conditional update using expected status/version and checking affected rows.
- Authenticated staff belong in `users`; suspects/witnesses/victims belong in `persons`.
- Investigation-to-person is many-to-many through `investigation_persons`; role rows can capture multiple roles a person plays in one investigation.
- Soft deletion needs explicit semantics and retained audit/history; it is not automatically legal erasure.
- Snowcem `users` table review: 55 columns were supplied; likely combines identity/auth, organizational role, registration, KYC, dealer profile, session, geography, and loyalty restrictions. Do not assert functional dependencies without inspecting constraints and application logic. `aadhar_number` was not shown as unique in the supplied DESCRIBE output.
- PostgreSQL partial unique indexes can enforce uniqueness among active rows; MySQL does not support PostgreSQL-style partial indexes.

## 2. KNOWLEDGE ACQUIRED

### What the learner has explained independently
1. **RBAC separation:** Learner proposed separating roles and user-role assignments, and modeling permissions separately; reason given was separation of concerns and roles having permissions. Initial suggestion was also to keep `role_id` in `users`.
   - Refinement: a single `users.role_id` works only for one role per user. Multiple roles require a many-to-many `user_roles` join table.
2. **Role history:** Learner proposed soft-deleting a `user_roles` row with `deleted_at` to preserve assignment history while removing it from active use.
   - Refinement: explicit `revoked_at`, `revoked_by`, `revocation_reason` better describe a security/business event. Use a partial unique index for one active `(user_id, role_id)` assignment while retaining historical rows.
3. **Authorization check:** Learner proposed checking the user's role when an evidence request arrives, rejecting unauthorized requests, logging the event, and using locking.
   - Refinement: request-time checks can still race with revocation; stale JWT claims and Redis caches also need a freshness strategy.

### Principles and mental models
- Keys identify/connect records; constraints enforce rules.
- Functional dependencies express business rules, not merely patterns in sample rows.
- Normalization reduces update anomalies and duplication while preserving dependencies.
- Join tables model many-to-many relationships and can carry relationship metadata.
- Authentication and authorization are distinct; authorization can change during a token's lifetime.
- Cache invalidation is a consistency problem, not just a TTL setting.
- Concurrency must be reasoned about as interleavings of operations.
- Database state is authoritative; tokens and caches are derived representations that may become stale.
- Revoked assignments may remain auditable but must never be treated as active grants.
- Containers are replaceable; persistent volumes preserve database files.

### Practical applications
- CaseFlow RBAC: `users`, `roles`, `user_roles`, `permissions`, `role_permissions`.
- Role assignment history: explicit revocation metadata plus partial unique index.
- Sensitive evidence downloads: current authorization and an explicit revocation-consistency boundary.
- Redis permission cache: version check and reliable invalidation for sensitive operations.
- SQL migrations should encode keys, constraints, and business rules rather than relying only on application checks.

## 3. MASTERY ASSESSMENT

Statuses: **Not started** = no meaningful study; **Learning** = explanation/discussion only or incomplete independent recall; **Practised** = hands-on exercise performed but independent mastery not established; **Understood** = independently explained and applied to a new scenario; **Mastered** = repeated independent explanation/application across varied scenarios and trade-offs.

| Topic | Status | Evidence |
|---|---|---|
| Docker CLI / Engine / Colima | Practised | Diagnosed stopped daemon, started Colima, verified Engine. Teach-back not tested. |
| Images, containers, volumes, port mapping | Learning | Explained and used; persistence experiment not yet performed. |
| Docker Compose | Practised | Compose file created and PostgreSQL started; exact file content not reviewed. |
| PostgreSQL connection / `psql` | Practised | Connected and ran verification queries and meta-commands. |
| Database/schema/table hierarchy | Learning | Explained; independent explanation not tested. |
| Keys and functional dependencies | Learning | Detailed explanation given; no independent classification exercise completed. |
| 1NF, 2NF, 3NF, BCNF | Learning | Re-explanation given; learner previously requested clarification; no quiz answers recorded. |
| Investigation lifecycle / atomic transitions | Learning | Discussed; no implementation or independent design defence recorded. |
| Entity relationships / association entities | Learning | Many-to-many model discussed; schema not implemented. |
| RBAC table separation | Learning | Correct separation idea given, but `users.role_id` limitation required correction. |
| Role revocation history | Learning | Soft-delete approach proposed; explicit revocation metadata then explained. |
| Partial unique indexes | Learning | Explained; no SQL written or executed by learner. |
| RBAC vs ABAC | Learning | Introduced; no independent scenario analysis. |
| JWT vs current authorization | Learning | Explained; no complete independent answer demonstrated. |
| Stale Redis authorization cache | Learning | Scenario explained; ideal answer supplied after learner requested direct answer. |
| Permission versioning / invalidation | Learning | Explained; no implementation or failure test. |
| Transactional outbox | Learning | Mentioned, not yet studied deeply or implemented. |
| TOCTOU / locking | Learning | Learner recognized request-time check and locking; race analysis explained, not independently solved. |
| UUID vs BIGINT | Not started | Introduced as next question; no answer yet. |
| SQL migrations / RBAC schema | Not started | No application tables created. |

**Nothing is marked Mastered.** Explanations and guided answers are not sufficient evidence.

## 4. KNOWLEDGE GAPS

### Misconceptions or incomplete reasoning
- A single `role_id` in `users` cannot represent multiple roles cleanly.
- `deleted_at` is generic; role revocation is better represented by explicit revocation metadata.
- A request-time authorization check does not automatically win against a concurrent revocation.
- Row locking does not invalidate stale JWT claims or Redis permissions.
- JWT permission version needs comparison with current state; a claim cannot self-validate freshness.
- Do not keep a DB transaction open while streaming a large evidence file.
- Keys, functional dependencies, 2NF, 3NF, and BCNF need independent recall and exercises.

### Unanswered questions
- Choose UUID or BIGINT for CaseFlow primary keys and defend the decision for performance, distributed systems, and API exposure.
- Independently derive when `user_roles` is required.
- Design role history and enforce one active assignment.
- Explain how to prevent stale cache authorization after revocation.
- State the exact consistency guarantee between an in-progress download and revocation.

### Practical gaps
- No SQL migration created or run.
- No CaseFlow application tables exist (last verified by `\dt`).
- No constraints or partial unique index implemented.
- No concurrent transaction/locking experiment.
- No Redis authorization cache or invalidation implementation.
- No end-to-end authorization tests.
- PostgreSQL data persistence across container recreation not tested.
- Current Compose and `.env` contents not reviewed; never print the secret value.
- Current Git state and Node version need re-verification when relevant.

## 5. PRACTICAL PROGRESS

| Item | State | Evidence |
|---|---|---|
| pnpm monorepo foundation | Reported complete | Commit `d368c9a`; not freshly inspected. |
| React/Vite app | Reported complete | Prior user confirmation. |
| NestJS API | Reported complete | Prior user confirmation. |
| Shared contracts | Reported complete | Prior user confirmation; sample API uses `InvestigationSummary`. |
| `.env` file | Created and Git-ignored | `git check-ignore infrastructure/docker/.env` printed the path. |
| Compose file | Created and used | `docker compose up -d` started PostgreSQL; contents not independently reviewed. |
| PostgreSQL container | Healthy at last check | `docker ps` showed `caseflow-postgres` healthy. |
| SQL migrations | Not started | No application tables verified. |

### Commands/experiments verified
- Docker CLI: 29.10.1; Compose: 5.8.0.
- Initial `docker info` failed because Colima daemon/socket was unavailable.
- `colima start` succeeded.
- Docker Engine: 29.5.2, Colima VM, ARM64, Ubuntu 24.04.4 LTS, about 1.9 GiB memory.
- `docker run --rm hello-world` succeeded.
- Compose pulled `postgres:17-alpine`, created a network and named volume, and started `caseflow-postgres`.
- Port mapping was `5432:5432`; health check returned `healthy`.
- `psql` connected to PostgreSQL 17.12 as `caseflow_user` to `caseflow`.
- `\l` listed `caseflow`, `postgres`, `template0`, `template1`.
- `\dt` returned no relations.

### Verify later
- Inspect Compose configuration and environment handling without exposing secrets.
- Confirm no secrets were staged or committed.
- Check current Git status and actual app files/scripts.
- Do not claim the React/API integration exists until verified.

## 6. REVISION SCHEDULE

### 1 day — 2026-12-16
- Explain image vs container vs volume vs Engine vs Colima from memory.
- Reproduce container status, health, and logs commands.
- Explain PostgreSQL server/database/schema/table hierarchy.
- Draw users ↔ user_roles ↔ roles and roles ↔ role_permissions ↔ permissions.
- Explain why one `role_id` on users is insufficient for multi-role membership.
- Evidence: teach-back plus command output.

### 7 days — 2026-12-22
- Revisit keys and functional dependencies.
- Identify candidate/composite keys from a new relation.
- Normalize an example through 1NF, 2NF, 3NF; explain a BCNF violation.
- Write the active-assignment partial unique index from memory.
- Explain stale JWT/Redis permission state and a revocation strategy.
- Evidence: independent schema exercise and spoken answer without notes.

### 21 days — 2027-01-05
- Rebuild Docker/PostgreSQL environment from project documentation.
- Verify data survives container recreation without deleting the named volume.
- Recreate RBAC schema from migrations.
- Test active assignment uniqueness and historical re-assignment.
- Run concurrent revocation/download authorization experiments.
- Explain permission versioning, invalidation, outbox, and failure modes.
- Evidence: working migrations/tests, experiment notes, independent design defence.

## 7. NEXT SESSION

**Resume exactly at the unanswered UUID vs BIGINT primary-key question. Do not repeat Docker installation, Colima startup, PostgreSQL connection setup, or introductory RBAC explanation.**

Question:
> Would you choose UUID or BIGINT for CaseFlow primary keys? Explain your choice considering (1) database performance, (2) distributed systems and multiple services, and (3) security and exposing IDs through APIs.

After the learner answers:
1. Grade reasoning and correct inaccuracies.
2. Decide the identifier strategy and record it as an ADR.
3. Inspect Compose/env handling and verify secrets are not tracked.
4. Design the first migration for `users`, `roles`, and `user_roles`.
5. Add primary/foreign/unique constraints and revocation metadata.
6. Add and test the partial unique index for active assignments.
7. Extend to permissions and role-permission mapping.
8. Add integration and concurrency tests.

Do not mark normalization or authorization mastered. Do not create all domain tables in one large migration. Do not add Redis/Kafka before a concrete requirement. Validate the schema before advancing.

## 8. MASTER LEARNING STATE

### Learner and learning method
- Prince Gupta, Senior Software Engineer.
- Goal: become a world-class Backend + AI Engineer through deep practical engineering.
- Main project: CaseFlow — Investigation & Intelligence Management Platform.
- Use synthetic data and simulated integrations only; no confidential I4C/production data.
- Teach with first principles, concrete examples, production failure modes, implementation, tests, and interview defence.
- Work one concept/question at a time. Do not assume tasks are complete. If the learner requests the direct answer, give it directly and then continue.
- Track explanation, independent answer, implementation, verification, and mastery separately.

### Architecture direction
- Start as a modular monolith; introduce distributed components only when justified.
- React + TypeScript frontend; NestJS + TypeScript backend; PostgreSQL primary relational database.
- Redis/BullMQ for caching and async work when justified.
- Kafka/Flink later for streaming; Kotlin later in the curriculum.
- Docker/Compose locally; Kubernetes and CI/CD in production-readiness phase.
- TypeScript contracts in a monorepo are compile-time contracts. HTTP JSON still needs runtime validation. Polyglot service boundaries need versioned schemas/OpenAPI or Protobuf/code generation.

### Original roadmap preserved
1. Foundation/domain modelling: requirements, user journeys, entities, relationships, schema, modular monolith, TypeScript, Git/config.
2. Backend: Node event loop/libuv, NestJS, DI, guards/interceptors/pipes, REST, validation, PostgreSQL, migrations, transactions, indexes, query optimization.
3. Frontend: React rendering/state/hooks, routing, TanStack Query, caching, pagination, forms, tests.
4. Security: sessions/JWT, OAuth2/OIDC, RBAC/ABAC, OWASP, password hashing/encryption, secrets, audit logs, service auth, rate limiting.
5. Redis/async: data structures, caching/invalidation, Redis Cluster, BullMQ, retries, DLQs, idempotency, distributed locks.
6. Kafka/distributed systems: producers/consumers, partitions, consumer groups, offsets, delivery guarantees, event-driven design, idempotency, outbox, backpressure, replay/recovery.
7. Integrations: REST, OpenAPI, auth/data mapping, timeouts/backoff, circuit breakers, rate limits, contract tests, versioning.
8. Kotlin/Flink: language fundamentals, architecture, transformations, event time/watermarks, windows/state, checkpoints/recovery, Kafka-Flink.
9. Production readiness: TDD, Jest/Supertest, Testcontainers, Playwright, performance, observability, Docker/Kubernetes, CI/CD, dependency scanning, incident simulation.
10. System design: architecture decisions, scaling/HA, failure scenarios, security trade-offs, capacity planning, performance, documentation, senior mock interviews.

### Handoff rule
At every session end, record what was covered, independently explained, implemented, verified, what remains uncertain, mastery evidence, revision dates, and one exact next action.

**Next action: answer the UUID vs BIGINT primary-key question.**
