# Learner answer ledger

A mix of exact short quotations from accessible learner messages and explicitly summarized answers. No invented answer or quiz score. Technical feedback is reconstructed.

| Challenge | Learner evidence | Assessment / correction |
|---|---|---|
| React JS variable | Paraphrase: normal JS updates variable, not DOM state; useState triggers rerender | Good notification intuition; explain scheduling/render/commit separately |
| React state preservation | Paraphrase: virtual DOM compares and replaces state | Incorrect cause; component identity/type/position/key |
| Two direct setters, one updater | “Final count will be 2” | Correct for initial 0 |
| Mixed updater/replacement challenge | Answer 2 recorded in earlier context; original exact question not available verbatim | Reconstructed challenge updater, replace 10, updater => 11; redo fresh |
| set5,*2,set3,+4 | “7” | Correct; explicitly asked proper queue concept afterward |
| Pending state | Asked why setCount(c+1) differs from setCount(c => c + 1) | Direct expression computed from snapshot; updater applied pending state |
| Reopen case | Paraphrase: REOPENED enum, previous/current status, who reopened, evidence, supervisor only, case_history | Strong history/permission ideas; not necessarily new state |
| Concurrency | “I will use atomic transaction and row level locking until the operation completes.” Also “Pessimistic lock”, “429” | Lock/transaction correct; revalidate and 409 not 429 |
| Three-table model | Paraphrase: Investigation, Users, User_investigation_mapping; suspect_id/victim_id on investigation | Staff/subjects distinct; many subjects per case |
| Association approach | Paraphrase: A/C, favor C; investigation person with case/person/role and unique constraint | Good junction idea; clarify separate role table if multiple role lifecycle |
| Delete record | Paraphrase: prefer deleted_at, cascade hard deletes | Retained history good; cascade dangerous for evidence/audit |
| Active email | Paraphrase: unique composite email/deleted_at prevents duplicate active | NULL distinct makes it insufficient under default; partial unique |
| Case sensitivity | “I don't think SQL is case sensitive. Like both the emails are same” | Depends DB/collation/operator; explicit lower policy |
| Query selection | Paraphrase: Query D lower(email) and active rows, half data filtered | Correct query; incorrect fixed execution-order assumption |
| Normalization | Paraphrase: decompose departments/users/cases/evidence; primary keys with department ID/name, user ID/uploader name; no FD; candidate pair case/evidence; claims BCNF | Useful split; minimal key/FD/2NF/BCNF corrections. Requested revision |
| Live production schema | Supplied DESCRIBE columns and said project is already live; requested Codex prompt | Correct caution; read-only audit then safe migration; no run |
| Historical modeling | Asked direct explanation/final ERD | No independent snapshot answer |
| Roles | Paraphrase: role ID on users, roles table, user_roles since permissions, separation of concern | Distinguish single role vs many-to-many roles, permission join |
| Revocation | Paraphrase: soft delete row and keep deleted_at to preserve assignment history | Correct direction; explicit revoked metadata preferred |
| Evidence access race | Paraphrase: check role on request, reject unauthorized, log/lock until complete | Incomplete stale cache/token & TOCTOU strategy; direct answer requested |
| UUID/BIGINT | No learner answer available | Resume here |

Learner explicitly postponed full Flink/security and skipped memoization topic. A request for the next topic is not evidence of understanding. 
