# CaseFlow — updated master learning state

**Learner:** Prince Gupta, Senior Software Engineer  
**Snapshot:** 2026-12-15  
**Project:** CaseFlow — Investigation & Intelligence Management Platform  
**Repo:** https://github.com/princegupta-dev/caseflow-investigation-platform  
**Local path:** ~/Projects/caseflow-investigation-platform

This standalone handoff consolidates accessible progress with the [unchanged earlier master](12-archives/originals/MASTER_LEARNING_STATE.md). The full knowledge repository provides detailed notes and source archive. Explanations do not establish mastery. Do not infer completed work from examples. Only use synthetic data.

## Current checkpoint — Milestone 5.9, 2026-12-31

Use this checkpoint for the implementation state. Sections 1–8 below preserve the December 15
learning record. Its empty-database observation and next implementation steps have been superseded.

- The [TypeORM guide and labs](../docs/learning/milestone-5.9-typeorm.md) cover the shared
  DataSource, 15 mapped tables, migration history, operational safeguards and the adoption decision.
- PostgreSQL 17.12 lab and existing public schema dumps matched after excluding migration bookkeeping,
  ownership, ACLs and volatile dump metadata. The lab has 3 roles, 9 permissions and 11 active grants.
  The existing database has 3 roles, 9 permissions and **zero grants**. No existing data or migration
  history was changed. Approval and reviewed reference-data reconciliation remain outstanding.
- Automated evidence includes 16 unit tests, 15 PostgreSQL integration tests and 2 end-to-end tests.
  The TypeScript and compiled migration commands were exercised in disposable labs. These results
  establish implementation behavior only. Independent learner practice and mastery remain unassessed.
- The original UUID versus BIGINT design defence is still open. The implemented mappings preserve
  the existing PostgreSQL design. No new identifier decision was inferred from the code.
- **Next independent exercise** — explain why a matching schema and an empty generated diff cannot
  justify recording both migrations as executed. Then reproduce the rollback experiment in the guide
  and predict the ledger entries before running it. Stay within Milestone 5.9.

## Historical record from 2026-12-15

## 1. SESSION SUMMARY

- Interview preparation for I4C full-stack JD: Kafka, Node/TS/React, external REST, authentication/authorization, audit, PostgreSQL, Flink/Kotlin, test and Kubernetes.
- Kafka initial first-principles tutorial: durable log, partitions/group/offset, ordering, replication/ISR, replay, delivery guarantees, dedupe/outbox, failures; Node KafkaJS experiment proposed, no execution evidence.
- Application security tutorial: authn/authz, CIA, JWT/session, OAuth/OIDC, RBAC/ABAC, mTLS/secrets, OWASP, hashing/encryption/audit, local Node exercise proposed. Learner disliked lecture style; full security and Flink postponed. Flink intro covered state/windows/event-time/watermarks/checkpoints; no execution.
- React: state vs JS variables, render/commit, snapshot/direct vs functional queued state, identity/keys, effects/cleanup/stale responses, memoization (skipped), TanStack Query cache. Independent queue answers recorded; no app experiment proof.
- Pivot to one flagship application: Git, monorepo, React/Vite, NestJS/contracts and shared cross-repo/language schemas; domain design M5 cases, persons, staff, history, normalization, keys/FDs, live schema review and safe migration.
- M5.4 actual Docker and PostgreSQL lab succeeded. RBAC table design, revocation, stale JWT/Redis authz, permission version/invalidation/outbox and TOCTOU discussed. UUID/BIGINT not answered.

## 2. KNOWLEDGE ACQUIRED (independent evidence vs taught)

Learner independently reasoned that state setters trigger React renders, correctly calculated mixed queued result 2 and later 7, but misattributed persistence to virtual DOM and missed another replacement example. Queue replacement versus pending updater clarified.

- Reopen case: independent proposal to keep history, previous/current status, actor/evidence, supervisor permission. Prefer event/transition CLOSED→IN_PROGRESS unless distinct workflow state needed.
- Transactions: atomic update and history, row-level pessimistic lock proposed correctly. Must recheck status after lock and return conflict (typically 409, not 429). Optimistic version condition alternative.
- Entity model: independent many-to-many relation idea; separate staff users from persons; association roles and uniqueness need cardinality clarity.
- Deletion: learner chose history-preserving soft delete; default composite unique with NULL doesn't enforce active-only uniqueness, cascade risky for retained evidence/history.
- Email: chose lower(email) and deleted_at IS NULL query; SQL case sensitivity depends on DB/collation and planner doesn't simply scan after filtering half.
- Normalization: reasonable decomposition attempt; FDs remain within relations, candidate key minimal; global evidence_id means case_id+evidence_id redundant; original relation can satisfy 2NF yet violate 3NF; BCNF every nontrivial determinant superkey.
- RBAC: proposed separate roles/user-role and permission structure; single role_id vs multiple assignment model needs refinement. Independent soft deletion proposal for revocation history; explicit revoked_at/by/reason and partial active unique.
- Evidence authorization: proposed current role check, rejection and locking; stale token/cache and TOCTOU require authoritative freshness boundary. Guided answer supplied, independent full explanation missing.
- Docker: actually started Colima and verified Engine; postgres Compose and psql. Image/container/volume, port, schema hierarchy explained but persistence not tested.

Mental models: React state is snapshot outside function; data integrity enforced by DB constraints; history describes events and current state answers present; tokens/caches derived not authoritative; distributed retries can duplicate work; runtime JSON requires validation even with TS types; introduce technologies only for concrete requirements.

## 3. MASTERY ASSESSMENT

Full [mastery matrix](10-learning-tracker/MASTERY.md), one status per topic.

- Practised: Git monorepo/format; Docker CLI/Engine/Colima; Compose; PostgreSQL psql.
- Learning: React state/effects/memo/query; shared contracts; Kafka; security; Flink intro; lifecycle/relationships/history/normalization/indexes/concurrency; RBAC/revocation/TOCTOU/caches/outbox; Docker internals; live migration reasoning.
- Not started: UUID/BIGINT decision, actual SQL migrations/schema, Kotlin code, CaseFlow Redis/async/streaming pipelines, readiness and system design deliverables.
- **Nothing marked Mastered or Understood without sufficient independent transfer evidence.** A correct narrow answer is progress, not automatic mastery.

## 4. KNOWLEDGE GAPS

- Re-explain normal variable vs ref vs state, scheduler vs virtual DOM, component identity, predict changed update queues, effect cleanup/caching.
- Candidate/super/primary/composite keys, FDs, 2NF/3NF/BCNF, lossless and dependency-preserving decomposition; independent exercise needed.
- Soft-delete uniqueness and case/collation semantics; run SQL test and query plan; decide retention rather than blanket cascade.
- Independent authorization revocation design, stale JWT/Redis version comparison, serialized boundary vs cancellation, outbox duplicates.
- Kafka practical crash/replay/group experiment; security and Kotlin/Flink deferred, no verified implementation.
- Cross-repo artifact and cross-language spec generation/runtime contract testing not demonstrated.
- UUID vs BIGINT unanswered; identifier ADR pending.
- PostgreSQL Compose source/env not inspected, port all interfaces, actual application DB role/pool and volume test pending.

## 5. PRACTICAL PROGRESS

- M1 repository reported complete.
- M2 push verified from supplied log d368c9a chore: establish monorepo foundation; root workspace/Prettier/EditorConfig files. Node 22.23.5 vs >=24 <25; final format:check not shown. Recheck.
- M3 React/Vite under apps/web reported done.
- M4 NestJS apps/api + packages/contracts @caseflow/contracts, InvestigationSummary, GET / and GET /cases/sample reported done. Hardcoded React sample last known; live integration unconfirmed.
- M5.1–5.3 designs discussed; not final schema.
- M5.4 Docker CLI 29.10.1, Compose 5.8.0; initial Colima socket missing; colima start successful, server 29.5.2 ARM64 Ubuntu 24.04.4, 1.913 GiB; hello-world successful.
- Created infrastructure/docker/.env (git check-ignore success), docker-compose.yml; postgres:17-alpine, docker_default network, docker_caseflow_postgres_data volume, caseflow-postgres healthy; published 5432 all interfaces. Connected psql 17.12 caseflow_user/caseflow; SELECT version(), current_database(), current_user, NOW(), \l success; \dt no relations.
- No migrations, constraints, concurrency experiment, Redis permissions, Kafka/Flink pipelines or end-to-end tests confirmed. No remote repository changes made for knowledge archive.

Evidence details in [progress](10-learning-tracker/PROGRESS.md), [Postgres](05-data/POSTGRES_AND_DOCKER.md), [learner answers](12-archives/LEARNER_ANSWERS.md).

## 6. REVISION SCHEDULE

Preserve original dates: +1 day 2026-12-16, +7 days 2026-12-22, +21 days 2027-01-05.

- +1: Docker/psql teach-back, RBAC joins, React queue+keys, state transaction/keys.
- +7: normalization new example, partial indexes/NULL/case, stale JWT/Redis authorization, Kafka partitions/delivery, effects/cache.
- +21: persistence and migrations if available, concurrent grant/revoke/download tests, idempotent outbox, Kafka crash/replay and deferred labs as appropriate.
  Evidence requirement: active recall before notes, actual execution logs and independent defense. No scheduled automation. See [full revision plan](10-learning-tracker/REVISION.md).

## 7. NEXT SESSION — EXACT CHECKPOINT

**Ask:** Would you choose UUID or BIGINT for CaseFlow primary keys? Explain database performance, distributed generation across services, and security/ID exposure through APIs.
Wait for learner answer unless direct answer is requested. Grade reasoning; decide identifier ADR; verify Compose and Git secret handling; create first migration for users, roles, user_roles; constraints/revocation metadata/partial unique active assignment; test duplicate, revoke, regrant and historical assignment; extend permissions/role_permissions, integration/concurrency tests. Do not create all tables at once. Do not repeat Docker installation unless issue arises. [Next session](00-start-here/NEXT_SESSION.md).

## 8. MASTER LEARNING STATE — continuation instructions

Goal: world-class Backend + AI Engineer, learn through one serious synthetic investigation platform and senior-level engineering defence.
Teaching loop: problem/analogy → internals → alternatives/tradeoff → learner implementation → break safely → fix/test → interview teach-back. One concept at a time; respond directly if requested. Record evidence, corrections, progress, unknowns, revisions and next checkpoint. Do not rush to add technologies.
Architecture: React/Vite TS, NestJS TS modular monolith, PostgreSQL; Redis/BullMQ later when useful; Kafka/Flink/Kotlin later; Docker Compose locally, Kubernetes and CI later; no confidential I4C data. Domain requirements case management, entity search/link graph, evidence, timelines, alerts, reports/audit, supervisors and admin permissions. Current case lifecycle OPEN→IN_PROGRESS→UNDER_REVIEW→CLOSED, reject to IN_PROGRESS, reopen event supervisor only. Earlier 11-table domain draft plus later four RBAC tables; provisional ERD, identifiers and migration pending.
Original phases: (1) foundation/domain, (2) backend, (3) frontend, (4) security, (5) Redis/BullMQ, (6) Kafka/distributed, (7) integrations/contracts, (8) Kotlin/Flink, (9) tests/deploy, (10) system design/defence. Full roadmap and source preserved.
Source limitation: not all assistant messages or original code are accessible verbatim. Topic records are reconstructed; original master and pasted roadmap are exact input copies. No invented implementation evidence.
**Resume with UUID versus BIGINT.**
