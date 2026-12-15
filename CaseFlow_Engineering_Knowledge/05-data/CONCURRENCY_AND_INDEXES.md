# SQL integrity, concurrency and active-only uniqueness

## Atomicity and locking
A transaction ensures all-or-nothing changes; isolation concerns interleavings. PostgreSQL Read Committed takes a new snapshot per statement and does not automatically make a separate read-modify-write safe. Pessimistic lock coordinates writers by blocking; optimistic version check detects conflict. Atomic updates can also avoid application read-modify-write. Avoid long transactions, establish consistent lock order, handle deadlock/retry, consider lock timeouts.
```sql
BEGIN;
SELECT id, status FROM investigations WHERE id = :id FOR UPDATE;
-- application validates state transition after lock
UPDATE investigations SET status = :next WHERE id = :id;
INSERT INTO investigation_status_history
  (investigation_id, from_status, to_status, actor_id)
VALUES (:id, :previous, :next, :actor);
COMMIT;
```
Pseudocode uses placeholder syntax, not direct psql. If any statement fails rollback; never insert history outside transaction. A retry safe operation may need idempotency key. Optimistic variant UPDATE ... WHERE id=:id AND version=:expected then increment version and check row count, insert history in same transaction.

## Soft-deletion uniqueness
Prince initially suggested UNIQUE(email,deleted_at). In normal PostgreSQL unique constraints, NULLs are distinct so two active rows (same email,NULL) may coexist. MySQL default behavior also allows multiple NULL in a unique key. PG15+ NULLS NOT DISTINCT is another semantic choice, but may constrain historical pairs too; partial unique index directly expresses desired rule.
```sql
CREATE UNIQUE INDEX uq_active_email
ON users (lower(email))
WHERE deleted_at IS NULL;
SELECT id FROM users WHERE lower(email) = lower($1) AND deleted_at IS NULL;
```
Default plain PostgreSQL text equality generally distinguishes case; MySQL depends on collation, so not universal. Define explicit normalization/case policy. Lower-expression index plus predicate supports typical lookup if planner recognizes matching condition; it isn't necessarily first filtering half the table and then scanning remaining rows, as learner suggested. B-tree indexes maintain entries and allow search; planner may still choose sequential scan on tiny tables. Partial index includes active rows only, predicate must be implied by query.

## Evidence and lab
Learner chose lower(email) + deleted_at IS NULL query correctly; a simulator for archive/reinsert was discussed, not an actual SQL execution. No query plan or real concurrency logs. Proposed lab: temp local table, duplicate active insert fails; archive first, insert again succeeds; attempt reactivation conflict; test mixed case. Compare EXPLAIN (ANALYZE, BUFFERS) on meaningful synthetic dataset. In two psql terminals lock same case and observe wait/recheck; rollback safely. See labs.
