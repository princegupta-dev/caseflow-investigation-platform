# Glossary — quick recall

| Term | Meaning |
|---|---|
| ADR | architecture decision record: context, options, decision, consequences |
| Render / commit | calculate UI tree / apply host changes |
| State snapshot | state value observed during a particular render |
| Functional updater | queued pure function from pending state to next |
| Reconciliation | compare component tree/identity and reconcile host changes |
| Server state | remote data cached with freshness/invalidation rules |
| DTO | boundary object for request/response, pair with validation |
| Contract | agreed API/message structure and semantics |
| Superkey | any set uniquely identifying a tuple |
| Candidate key | minimal superkey |
| Primary key | chosen candidate key |
| Foreign key | references another key, preserves referential integrity |
| FD | X → Y: same X implies same Y under rules |
| Prime attribute | in some candidate key |
| 1NF / 2NF / 3NF / BCNF | values/no repeating groups; no partial non-prime dependency; FD superkey-or-prime; every nontrivial determinant superkey |
| Partial unique index | uniqueness over rows satisfying predicate |
| Pessimistic lock | coordinate by lock before update |
| Optimistic lock | compare expected version/state, detect conflict |
| TOCTOU | time of check vs time of use race |
| RBAC / ABAC | role-based / attribute-based access control |
| JWT / OIDC | signed token format / identity protocol built on OAuth2 |
| Revocation | withdraw prior grant, retain historical metadata if required |
| Outbox | event intent stored atomically with DB mutation |
| Idempotency | retrying same logical action yields no extra business effect |
| Kafka partition / offset | ordered log shard / position |
| Consumer group | independent logical subscriber with partition assignments |
| ISR | in-sync replicas for a Kafka partition |
| Lag | gap in consumer position versus produced log |
| Watermark | estimate of event-time progress |
| Checkpoint | consistent recoverable execution state |
| Image / container / volume | packaged template / instance / persistent storage |
| Colima | local Linux VM/runtime environment for Docker on macOS |
| psql | PostgreSQL CLI client |
| Expand/migrate/contract | backward-compatible deployment and data transition sequence |
