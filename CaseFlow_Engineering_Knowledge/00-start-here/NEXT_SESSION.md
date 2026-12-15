# Resume checkpoint

**Last confirmed PostgreSQL state:** healthy PostgreSQL 17.12 in Docker; `\dt` displayed no relations. No application migration confirmed. Do not repeat basic Docker setup unless the learner has a new failure.

## First question (unanswered)
Would you choose UUID or BIGINT as CaseFlow primary keys? Defend your choice considering:
1. Database performance (index size, locality, storage, joins).
2. Distributed generation across multiple services (coordination and collision).
3. API exposure and security (enumerability versus authorization).

Do not turn this into a completed decision before Prince answers. Ask about UUIDv4 versus time-ordered UUID and separate public/internal IDs if useful. UUIDs reduce predictability but never replace object-level authorization. Grade his reasoning, then document a decision.

## Next implementation sequence
- Verify Git status, Node engine version, Compose secret handling privately; bind local DB to loopback if appropriate.
- Decide identifier strategy; write an ADR.
- Build the first SQL migration for users, roles and user_roles, with named constraints and revocation metadata.
- Verify PK/FK constraints; add partial unique index for active assignments; test duplicate grant, revoke, regrant and history.
- Extend to permissions/role_permissions; test invalid references and revocation race.
- Discuss SQL migrations vs ORM schema synchronization, pooling, transactions, integration tests against real PostgreSQL.
- Only then proceed to further tables and CaseFlow endpoints.

## Exit criteria
Migration and rollback strategy documented; reproducible local/test setup; commands/test outputs recorded; one independently defended design. Nothing here is claimed complete yet.
