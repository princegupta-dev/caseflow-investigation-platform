# Senior interview bank — active recall

Attempt aloud before checking cues. These questions reflect studied subjects and planned interview scope; cues are not proof of independent answers.

| Question | Expected reasoning / follow-up |
|---|---|
| Why doesn't normal JS variable rerender React? | Scheduler, snapshots, ref vs state, render vs commit |
| Why direct setter vs function? | Replacement evaluated now vs queued pending state updater; mixed example |
| When does state reset? | identity/type/position/key, not DOM diff |
| What happens when changing route quickly? | effect cleanup, AbortController/stale results, server state |
| 5k results? | server pagination, stable sort, virtualize rendered rows, authorization scope |
| Different repos and languages share contract? | versioned artifacts vs OpenAPI generation, runtime validation and compatibility |
| Case closes while another supervisor reopens? | atomic state/history, lock/recheck or optimistic version, 409 |
| Why DB transaction alone not enough? | isolation and interleavings |
| User email may be reused after archival? | partial unique index and NULL/case policy |
| Compare candidate/primary/superkey and BCNF? | minimality, prime attribute, determinant, new FD exercise |
| Why preserve previous role? | revocation metadata, historical assignment uniqueness |
| Valid JWT after revoke? | current authz/version, authoritative checks, fail closed, boundary |
| How prevent evidence ID guessing? | ID format is not authz; scope every request |
| How store evidence? | object store + metadata, checksum, custody, lifecycle |
| Why Kafka over BullMQ? | retained replayable log / independent groups vs job queue |
| 12 partitions and 15 consumers? | max 12 active partition owners in group |
| DB committed, consumer crashed before offset? | replay, transactional dedupe, commit after |
| Why acks=all with minISR? | durability/availability, ISR and leader election |
| Provider 50 rps with timeouts? | concurrency budget, retries w jitter, rate limit/queue, circuit breaker |
| Why Flink after Kafka? | stateful event-time computation, windows/checkpoints, late events |
| How verify local container persists data? | named volume experiment, no down -v |
| UUID vs BIGINT? | pending; index locality/size, coordination, API exposure, no authz substitute |
| Unit vs integration vs contract tests? | isolate policy vs real DB/external boundaries, CI |
| How prove production readiness? | tests, observability, least privilege, incident recovery |

Practice state: answers to React mixed queues (partial success), lifecycle history, locking, relationship model, soft-delete, normalization and RBAC were recorded. Other questions remain unverified in this conversation.
