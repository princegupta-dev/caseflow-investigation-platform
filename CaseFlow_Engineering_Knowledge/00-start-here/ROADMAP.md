# Ten-phase curriculum and delivery targets

Original roadmap: [unaltered pasted text](../12-archives/originals/Pasted%20text.txt). Milestones 1–5 are individual foundation tasks, not the same as phases 1–5. Proposed planning horizon: approximately 60 days with focused expert-paced work; not a promise or proof of completed work.

| Phase | Focus | Deliverable | State |
|---|---|---|---|
| 1 | Requirements, modelling, relational schema, modular architecture, TS, Git, config | Skeleton + architecture | In progress (M5) |
| 2 | Node event loop/libuv, Nest modules/controllers/providers/DI/guards/pipes/interceptors, REST, DTOs, migrations, transactions/indexes | Investigation API | Skeleton reported; full work pending |
| 3 | React rendering, hooks, Router, TanStack Query, forms, caching/invalidation, pagination/virtualization, tests | Dashboard | Introductory study; skeleton reported |
| 4 | Sessions/JWT, OAuth/OIDC, RBAC/ABAC, OWASP, hashes/encryption, Vault, audit, service auth, rate limits | Secure app | Theory and RBAC modelling; deferred full security lab |
| 5 | Redis structures/cache/cluster, BullMQ, retries, DLQs, idempotency, locks | Reports/notifications | Concepts discussed; implementation pending |
| 6 | Kafka producers/groups/offsets/guarantees, outbox, retries, backpressure, replay | Investigation event pipeline | Initial tutorial only |
| 7 | REST integrations, OpenAPI, auth/mapping, timeouts/backoff, circuits, limits, contracts/versioning | Simulated provider integrations | Shared contracts reported; polyglot theory |
| 8 | Kotlin, Flink architecture, transforms, event time, watermarks, windows/state/checkpoints | Suspicious activity stream on synthetic events | Intro discussed; explicitly deferred |
| 9 | TDD, Jest/Supertest, Testcontainers, Playwright, performance, logs/metrics/traces, Docker/K8s, CI scanning, incidents | Tested deployable platform | Local Postgres verified; rest pending |
| 10 | ADRs, system design, HA, scale, security, capacity, failure recovery, mock interviews | Portfolio + defensible case study | Pending |

## I4C interview relevance
Original job profile: Delhi, 4–8 years; React 18+/TypeScript, NestJS or Fastify, Kafka, Kotlin/Flink, PostgreSQL, external REST, authorization/audit, security and tests/Kubernetes. CaseFlow deliberately maps these requirements to synthetic investigation workflows. It must not claim affiliation or access to confidential systems. Focus on learning and verified demos, not reproducing an existing interface.

## Foundation milestones
1. Git and repository setup — reported complete.
2. pnpm monorepo — commit/push evidence.
3. React/Vite — reported complete.
4. NestJS / shared TS contracts — reported complete; cross-repository questions followed.
5. Domain modelling and PostgreSQL — ongoing: lifecycle, relationships, normalization, historical design, Docker Postgres, RBAC design; next identifiers and first migration.
