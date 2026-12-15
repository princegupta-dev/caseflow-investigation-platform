# Production engineering — planned, not completed

CaseFlow target mapping: TDD (red → green → refactor), unit tests for transition policy, integration tests (Nest + actual PostgreSQL/Testcontainers) for constraints and races, contract tests across provider/consumer, UI component tests with Vitest, end-to-end Playwright for role-dependent flows. Unit tests alone cannot establish actual PostgreSQL uniqueness/locking. CI runs reproducible install, formatting/typecheck/lint, test suites, dependency/security scanning, build images, and controlled deploy.

Observability: logs answer what happened, metrics how often/how much (latency, error rate, saturation, queue lag, outbox age), traces show request path and dependency bottleneck. Audit has different business/security purpose than debug logs; restrict access. Define SLOs and failure budgets only based on real requirements. 
Docker image and health check locally verified for PostgreSQL; application containers, Kubernetes manifests/deploy, CI pipelines and scans unverified. Kubernetes readiness decides receiving traffic; liveness can restart stuck process; startup probe helps slow starts. Configure resource requests/limits, graceful shutdown, connection draining and secrets with approved management. Do not conflate readiness with data integrity.
 
Failure exercises: migration rollback, DB timeout, concurrent transition, duplicate event, cache stale role, provider 429/timeout, worker failure, broker lag, Flink restore, unauthorized search and evidence download. Simulate in isolated local/test stack using synthetic data. Record baseline, fault injection, observed behavior, fix, regression test, residual risk.

Portfolio defence: architecture diagram, ADRs, test outputs, README commands, realistic trade-offs; clearly distinguish implemented and planned features.
