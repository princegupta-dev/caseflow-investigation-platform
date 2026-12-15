# Session chronology — reconstructed, not verbatim

Dates not available for every turn; sequence preserved as far as accessible. See topic notes for full learning reconstruction.

1. **Interview preparation request**: I4C Full-stack role, interview listed Wednesday Nov 25 2026 11–12 IST. Core TypeScript, React, Node, Kafka, Flink/Kotlin, external REST, auth/audit, PostgreSQL tests/Kubernetes. Asked for first-principles experiments and senior questions.
2. **Session 1 Kafka**: durable log, partitions, offsets/groups, replay, delivery, replica/ISR, retry and dedupe, KafkaJS sample. No lab results available.
3. **Session 2 security**: CIA, authn/authz, JWT/sessions, OAuth/OIDC, RBAC/ABAC, secure secrets, OWASP, encryption, service auth and Node exercise. Learner disliked explanation style and asked for short prompt for experimental learning. 
4. **Stream processing intro**: local rolling count motivation, state/event time/watermarks/checkpoints; learner explicitly decided to do Flink and security some other time.
5. **React sessions**: render/state snapshots, direct vs updater queue, preservation misconception; predicted 2, incorrect middle challenge, correctly 7; requested explanation why callback sees pending state. Effects, memoization skipped, TanStack Query study. No run logs.
6. **Pivot**: insisted on a flagship project and incremental challenges through every concept, not disconnected tutorials; asked timeline expert pace. Original roadmap preserved in Pasted text.txt.
7. **M1–M2**: Git setup reported complete. M2 pnpm monorepo, Node engine warning, formatting fail then writes, commit d368c9a push success. 
8. **M3–M4**: React/Vite, NestJS and contracts reported completed. Asked about deploying separate repos and different servers; revisited cross-language contracts after M5 introduction. No codegen/publish proof.
9. **M5.1**: proposed REOPENED, actor/reason/evidence/history and supervisor only; discussed event vs state. Identified transaction/pessimistic row lock; 429 corrected to 409.
10. **M5.2**: initially investigation/users/mapping, suspect/victim columns; refined persons association and roles. Soft delete and cascade; active uniqueness composite NULL issue; collation/lowercase query answer and index mental model correction.
11. **M5.3**: work schema review (live MySQL), safe migration and Codex prompt; returned to keys, 1NF–BCNF, proposed decomposition, FD/candidate key corrections. Asked historical model/ERD and further normalization explanation. 
12. **M5.4**: Docker client installed, stopped Colima daemon; started VM and hello-world succeeded. PostgreSQL Compose healthy, .env ignored, connected psql 17.12, no application tables. Supplied logs from local macOS.
13. **RBAC**: learner proposed role table/role_id/user_roles, then soft-delete history. Discussed permissions, revocation, stale JWT/Redis, outbox, TOCTOU; learner requested direct answer. Exact next question UUID vs BIGINT unanswered; SQL migration not begun.
14. **Knowledge management**: asked for eight-section learning record/master, then whether to copy full chat into one or multiple Markdown files. Original master supplied; now this structured repository combines it with accessible previous history.
