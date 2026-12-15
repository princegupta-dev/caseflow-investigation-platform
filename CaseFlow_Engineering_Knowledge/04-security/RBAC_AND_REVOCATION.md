# RBAC, role history and authorization consistency

## Relationship model
users ↔ user_roles ↔ roles ↔ role_permissions ↔ permissions.
A single users.role_id is simpler for exactly one role; join table permits multiple roles, multiple users in one role and assignment history. Learner proposed both role_id and user_roles, then accepted separation-of-concerns reasoning; independent distinction between cardinalities still needs testing. Do not retain both as conflicting role sources without a defined purpose.

Proposed role assignment columns: id, user_id, role_id, granted_at, granted_by, revoked_at, revoked_by, revocation_reason. Explicit revocation represents the business event better than generic deleted_at; learner independently suggested soft delete to preserve history. Keep inactive links for audit, exclude from permission queries. Enforce one active assignment per pair:
```sql
CREATE UNIQUE INDEX uq_user_role_active
ON user_roles (user_id, role_id)
WHERE revoked_at IS NULL;
```
Illustrative SQL; no migration executed. Constraints should also prevent nonsensical interval metadata, and FKs should preserve audit relationships.

## Authorization request race
Learner: check role at request time, reject unauthorized, probably log/lock until operation complete. Good direction, incomplete interleaving:
1. User grants cached permission; request validates JWT and reads cache.
2. Supervisor commits revocation.
3. Request acts with stale permission.
Valid signature, DB locks on unrelated rows and cache TTL do not fix stale decisions. Specify boundary: no *new* download authorization accepted after revocation commits, versus cancellation of already-started streaming. These are different guarantees.

For sensitive local DB actions, serialize permission read/check and change on a shared coordination row/transaction or use authoritative state with clearly defined semantics. A revocation transaction changes role assignments, increments authz_version and inserts an outbox event atomically. JWT/version comparison must reference current authoritative version; claim cannot detect its own staleness. Cache invalidation is eventually delivered; strict authorization should fail closed or query authoritative state when freshness cannot be guaranteed. Use version-keyed payloads; guard out-of-order invalidation events. Redis failure policy must be explicit. No long DB transaction for streaming file; authorize at boundary, issue short-lived scoped download access, and handle cancellation separately if required.

## Learner evidence
- RBAC design: partly correct independent answer, refined cardinality.
- Revocation history: independent soft-delete reasoning.
- Race: role check/lock proposed; ideal freshness strategy was provided after learner requested direct answer.
- No role tables, caches, tokens or security tests confirmed.

## Proposed tests
Grant twice (second rejected), revoke then regrant (2 historical rows, 1 active); user with multiple roles; inactive link grants nothing; valid old JWT after revocation denied; stale Redis and outage; concurrent revoke/download with serialized authorization boundary; repeated outbox event idempotent. Distinguish 401 vs 403 and audit outcome. No test executed yet.
