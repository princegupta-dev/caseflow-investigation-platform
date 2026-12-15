# Labs and experiments — track execution explicitly

Only Docker/psql and formatting/Git commands below are verified from conversation. Other labs were discussed or newly reconstructed/proposed; don't copy them into a progress report as completed. All local synthetic data. Each lab should record source commit, version, prediction, actual output, failure, fix, test.

| Lab | State | Task and acceptance criteria |
|---|---|---|
| L01 Git/format | Verified supplied commands | d368c9a pushed, format changed then unchanged; final format:check pending |
| L02 Docker/Colima | Verified supplied commands | initial unavailable socket; colima start; hello-world worked |
| L03 PostgreSQL | Verified supplied commands | healthy and psql connection; no tables |
| L04 React queue | Concept answers only | predict new sequence, verify logs/button, reset key |
| L05 React effects/query | Proposed | navigate rapid IDs; no stale display, check network/cache/cleanup |
| L06 KafkaJS | Proposed earlier | broker/topic, groups, partitions, offsets, restart, replay; see Kafka |
| L07 Security API | Proposed earlier/deferred | local synthetic role scope tests and token expiry/revocation |
| L08 Volume | Pending | fixture survives normal container recreation retaining volume |
| L09 Active unique | Pending | duplicate active reject, archive, regrant, mixed case |
| L10 Row locks | Pending | two terminal conflict, recheck, atomic history |
| L11 RBAC schema | Pending | migration from empty DB, constraints, grant/revoke/role join |
| L12 Authz race/outbox | Pending | old token/cache denied after boundary; duplicate events no extra effects |
| L13 Polyglot contracts | Proposed | spec → TS and second-language client, mock/test compatibility |
| L14 Flink/Node window | Intro/deferred | out-of-order/duplicate/restart baseline, then Flink checkpoint |
| L15 Production failure | Pending | provider timeout/429, graceful failure, CI integration |

## L09 reproducible psql example (new illustration, not run)
Use a disposable test database/session; TEMP table disappears with session.
```sql
CREATE TEMP TABLE lab_users (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 email text NOT NULL,
 deleted_at timestamptz
);
CREATE UNIQUE INDEX lab_email_active ON lab_users(lower(email))
WHERE deleted_at IS NULL;
INSERT INTO lab_users(email) VALUES ('a@example.test');
-- expect unique violation:
INSERT INTO lab_users(email) VALUES ('A@example.test');
UPDATE lab_users SET deleted_at=now() WHERE id=1;
INSERT INTO lab_users(email) VALUES ('A@example.test');
SELECT id,email,deleted_at FROM lab_users;
```
In psql autocommit, expected failing statement does not abort subsequent statements. In explicit transaction rollback/savepoint required. Predict rows before execution.

## L10 concurrency outline (not run)
Use isolated lab schema; create a table with single synthetic case row. Session A BEGIN; SELECT ... FOR UPDATE on row; update status. Session B BEGIN; SELECT ... FOR UPDATE same row should wait. Commit A; B resumes and sees latest status under Read Committed, must validate transition anew. Roll back B if conflict. Record wait/observed status. Add separate test that failed history insert rolls back case update. Clean up test table only, never production.

## L08 volume outline (not run)
Record named volume and a synthetic persistent fixture in local caseflow DB; stop/remove/recreate container using same Compose project and volume without -v, check fixture remains. Verify setup before modifying; don't delete existing production data. Drop only lab fixture after check.
