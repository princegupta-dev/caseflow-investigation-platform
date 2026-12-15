# Milestone 5.1–5.2 — domain modelling

## State machine
```text
OPEN -> IN_PROGRESS -> UNDER_REVIEW -> CLOSED
                      ^           |
                      |___________| rejection returns to IN_PROGRESS
CLOSED -> IN_PROGRESS (CASE_REOPENED; supervisor only)
```
Transition rules and authorization depend on the previous state and action. A case is in a current state; a reopen is often an event describing how it arrived at IN_PROGRESS. Do not add REOPENED merely for history; add it only if it has distinct workflow behavior.

Learner proposed REOPENED enum, previous status, who reopened, evidence and separate case_history; supervisor-only reopening. Good independent reasoning about authorization and history. Refinement: retain actor, reason, timestamps, from/to status, action; link multiple evidence records through a join table if needed. Ensure justification evidence belongs to same investigation. Store current status for efficient reads and insert status history atomically.

## Concurrent state updates
Prince independently proposed atomic transactions, row lock, pessimistic lock; answered HTTP 429 for concurrency conflict. Correction: typically HTTP 409 Conflict (429 is rate limit). Lock investigation, read current state, check transition and authorization after lock, update and insert history, commit. Optimistic alternative: conditional update with expected version/status, check affected rows. Read Committed alone does not prevent lost updates from application read-modify-write patterns.

## People, staff, relationships
Learner initially proposed investigation, users, user_investigation_mapping with suspect_id/victim_id on investigation. That restricts cardinality and confuses authenticated staff with investigation subjects.
- users: staff identity and login, roles, assignment.
- persons: synthetic people/entities being investigated, not necessarily accounts.
- investigations: case metadata and state.
- investigation_assignments: staff assignment, time and actor.
- investigation_persons: association of an investigation and person, optional relationship metadata.
- investigation_person_roles: one association can carry multiple roles (suspect, witness, victim); real business rules determine valid combinations.
A case can include many persons and a person can appear in many cases. Association rows can record relationship attributes. Unique (investigation_id, person_id) prevents duplicate links; unique (association_id, role) prevents duplicate roles. For temporal relationships, choose a partial active uniqueness constraint or explicit intervals based on requirements.

Learner chose options A/C and favored separate association design; described a single relation with person role. Clarify distinction between a 3-way role-bearing join and an association with separate roles. Both are valid for different metadata/lifecycle needs; the final model is provisional until constraints are implemented.

## Deletion
Learner prefers soft delete with deleted_at; also suggested cascading on hard delete. Soft deletion retains historical rows but all active queries must apply correct semantics. CASCADE is appropriate for purely dependent data where erasure is intended; for evidence and history, RESTRICT or controlled archival/deletion workflow may be preferable. Retention/legal erasure policy is a separate requirement. Historical records may reference inactive users without granting them access.
