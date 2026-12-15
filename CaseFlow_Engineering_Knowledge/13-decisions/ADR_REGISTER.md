# ADR register — candidate decisions, not signed-off production architecture

| ID | Decision | State | Why / consequence |
|---|---|---|---|
| 001 | Modular monolith initially | Direction from prior master | Simple ownership/transactions; extract only justified |
| 002 | pnpm monorepo / TS contracts | Reported implemented | shared build artifacts, runtime validation still needed |
| 003 | PostgreSQL as relational source | Direction + local setup verified | integrity, joins, transactions; migration needed |
| 004 | Reopen as transition/event | Proposed/refined | current IN_PROGRESS, preserve history |
| 005 | Separate staff and investigation persons | Proposed | identity vs subjects; many-to-many association |
| 006 | Preserve current + domain history | Proposed | atomic status/history, audit distinct |
| 007 | Multi-role join + explicit revocation | Proposed | one active pair, partial uniqueness; no schema yet |
| 008 | Object storage for evidence bytes | Proposed | DB metadata/checksum/custody; actual storage not built |
| 009 | Shared cross-stack contracts via schema | Guidance | versioned OpenAPI/Protobuf etc; no actual publish |
| 010 | UUID vs BIGINT | **Unanswered** | next decision; consider size/index locality, coordination, authorization |
| 011 | Strict authorization boundary/outbox | Proposed | define freshness and stream cancellation policy |
| 012 | Redis/Kafka/Flink introduced only when required | Direction | no premature distributed systems |

## ADR template
Context and requirements; alternatives; constraints; decision and owner/date; consequences; evidence/test; risks/rollback; revisit trigger. Status proposed/accepted/superseded/rejected. Do not mark accepted merely because a mentor suggested it.
