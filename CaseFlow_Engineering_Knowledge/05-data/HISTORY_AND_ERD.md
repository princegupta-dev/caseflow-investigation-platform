# Historical modelling and proposed ERD

Status: discussed/design only. No migration has run. Diagram combines earlier domain sketch and later RBAC refinement; it is not an observed database. Use transaction/event requirements before finalizing. Exact physical keys and types pending UUID/BIGINT decision.

## Preserve meaning over time
Current data answers “what is true now?” history answers “what happened?” A department/user renamed today need not rewrite past audit semantics. Store current references for joins, plus snapshot values when event meaning requires them (e.g. price at order time, uploader display name if historically material). Snapshot selective immutable facts; do not copy entire mutable object everywhere.
- Current row + append-oriented status/assignment history for lifecycle.
- Temporal version rows with valid_from and valid_to (half-open [start,end)); distinguish business effective time from recorded time if needed.
- Audit log records actor/action/outcome/context; not a substitute for domain history and not necessarily sufficient to rebuild state.
- Event sourcing treats domain events as canonical history and derives current state; do not introduce without need.
- Evidence bytes in object storage and metadata/reference in DB; SHA-256 checksum detects changed bytes when verified against trusted digest, does not prove uploader identity or provenance. Record custody/actions, access scope and storage integrity. No real object storage implemented.

## Earlier and refined designs
Earlier 11 proposed tables: departments, users, investigations, investigation_assignments, persons, investigation_persons, investigation_person_roles, evidence, investigation_status_history, transition_evidence, audit_logs. Later RBAC discussion adds roles, user_roles, permissions, role_permissions. Thus refined conceptual set is 15 tables, not a final locked migration. Global role enum or users.role_id should not duplicate multi-role source of truth.

```mermaid
erDiagram
  DEPARTMENTS ||--o{ USERS : contains
  USERS ||--o{ USER_ROLES : receives
  ROLES ||--o{ USER_ROLES : assigned
  ROLES ||--o{ ROLE_PERMISSIONS : grants
  PERMISSIONS ||--o{ ROLE_PERMISSIONS : included
  USERS ||--o{ INVESTIGATIONS : creates
  USERS ||--o{ INVESTIGATION_ASSIGNMENTS : works
  INVESTIGATIONS ||--o{ INVESTIGATION_ASSIGNMENTS : assigned
  INVESTIGATIONS ||--o{ INVESTIGATION_PERSONS : includes
  PERSONS ||--o{ INVESTIGATION_PERSONS : linked
  INVESTIGATION_PERSONS ||--o{ INVESTIGATION_PERSON_ROLES : plays
  INVESTIGATIONS ||--o{ EVIDENCE : contains
  USERS ||--o{ EVIDENCE : uploads
  INVESTIGATIONS ||--o{ INVESTIGATION_STATUS_HISTORY : transitions
  USERS ||--o{ INVESTIGATION_STATUS_HISTORY : acts
  INVESTIGATION_STATUS_HISTORY ||--o{ TRANSITION_EVIDENCE : cites
  EVIDENCE ||--o{ TRANSITION_EVIDENCE : supports
  USERS ||--o{ AUDIT_LOGS : acts
```
Relationships drawn as required parent for each child; optionality (system actor, optional department) must be explicitly decided.

| Table | Proposed key / important fields |
|---|---|
| departments | id, name |
| users | id, department_id FK if required, email, name, status |
| roles / permissions | id, unique stable name/code |
| user_roles | id, user_id, role_id, granted/revoked metadata; active partial uniqueness |
| role_permissions | composite role_id/permission_id or equivalent unique pair |
| investigations | id, title, description, priority, status, creator FK, version |
| investigation_assignments | id, case FK, staff FK, assigned/ended metadata; active constraint according to single vs multiple investigator rule |
| persons | id, person facts and synthetic identifiers |
| investigation_persons | id, case/person FKs; unique pair |
| investigation_person_roles | association FK, role; unique pair |
| evidence | id, investigation_id, uploader_id, object key, checksum, type, timestamps |
| investigation_status_history | id, investigation_id, actor, action, from/to, reason, timestamp |
| transition_evidence | history/evidence pair, ensure same case |
| audit_logs | id, actor/action/resource/outcome/time/correlation, minimal JSONB context |

History and current status must be atomic; evidence linking to same case may require composite FKs or trusted transactional constraint logic. Decide retention, archival, authorization and unique constraints explicitly. Avoid full migration before RBAC slice validated.

## Practice
Learner asked for historical model explanation/final ERD; snapshot challenge not answered independently. Revise by designing what happens when uploader changes name or supervisor transfers team; determine when snapshot vs join correct. 
