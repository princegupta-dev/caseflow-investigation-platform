# Revision — active recall schedule

Dates preserved from prior master (2026-12-15 baseline; relative intervals +1/+7/+21). No reminders created; use as study schedule. Reschedule if session timing moves. Use teach-back before reading notes.

## +1 day — 2026-12-16
- Reproduce local Docker status/health/psql commands, explain CLI/Engine/Colima/image/container/volume and server/database/schema/table.
- Draw multi-role RBAC joins and explain role_id vs user_roles; distinguish revoke vs delete.
- Predict one fresh React direct/updater queue and explain identity vs virtual DOM.
- Recall candidate key vs superkey and FK; explain state transition/history atomicity.
Evidence: notes-free answer and actual command output if run. Don't treat prior outputs as new.

## +7 days — 2026-12-22
- Classify candidate/composite keys, FDs, normalize a fresh example to BCNF, identify dependency preservation issue.
- Write active email and assignment partial indexes; explain NULL uniqueness and case collation.
- Explain JWT/cache freshness and revocation TOCTOU; defend boundary.
- Kafka: partition/group offset/lag/at-least-once/replay; predict consumer crash result.
- React: effects cleanup & stale search, query key/staleTime/gcTime.
Evidence: independent schema and explanations, local lab if time.

## +21 days — 2027-01-05
- Recreate PostgreSQL container without deleting volume; prove disposable fixture persistence.
- Recreate RBAC migrations if completed by then, test grant/revoke/regrant and concurrency.
- Verify authorization freshness with stale token/cache scenario; simulate outbox duplicate.
- Kafka controlled crash/replay experiment, security local experiment and Flink intro only if no longer deferred.
- Defend selected identifier strategy and architecture tradeoffs; record tests/commits.
Evidence: logs, committed tests and independent explanation. If project has not reached these steps, preserve pending status and schedule after implementation.
