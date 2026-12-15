# Real-world normalization exercise — live Snowcem users table

Learner supplied MySQL DESCRIBE-style output for a live project (55 columns in prior master record). This is a review of schema shape, not live database inspection. Do not run DDL on production based on these notes. No rows or credentials were provided and no changes confirmed. Keep these notes private.

## Observed fields grouped by responsibility
- Identity/auth: id bigint auto_increment PK; created_at, updated_at, deleted_at, mobile_number (unique), email (unique), password_hash, first_name, last_name, mobile_verified_at, last_login_at, active_session_device_id.
- Roles/org: role (large enum), role_id, reports_to_user_id, employee_code (unique), sales_officer_id, approved_by.
- User lifecycle: status enum active/blocked, is_active, registration_status, approval_status, approved_at, registration_rejection_reason, resubmission_count, source, imported_from_batch_id.
- Geography/profile: pincode, address, city_id, state_id, dealer_legal_name, snowcem_dealer_id (unique).
- KYC: pan (unique), pan_dob, pan_card_name, pan_document_url, aadhar_number (not marked unique in supplied output), aadhar_document_url, aadhar_back_document_url, kyc_status, kyc_rejection_reason, aadhaar_provider_reference_id, aadhaar_provider_transaction_id, aadhaar_verification_status, aadhaar_verified_at, pan_name, aadhaar_kyc_status, pan_kyc_status, bank_kyc_status, needs_manual_kyc_review.
- Loyalty constraints: redemption_blocked.

## Potential issues to investigate, not confirmed defects
Redundant representation role/role_id or status/is_active can diverge unless clearly defined/generated; overlap among registration/approval/KYC statuses may be intentional separate state machines; pan_card_name vs pan_name could represent two sources, not necessarily duplicates. Many nullable role-specific fields can signal distinct profiles (dealer vs staff); auth/session fields and sensitive KYC often deserve separate lifecycle, access and retention controls. Geography relation may imply city→state but must inspect business rules. Wide tables are not automatically unnormalized. Single-role production design can be reasonable; don't force CaseFlow multi-role requirement onto it.

MySQL unique indexes on email/mobile/PAN can prohibit re-registering soft-deleted rows depending on business rule. PostgreSQL partial-index DDL isn't directly portable; for MySQL evaluate generated-column/functional index and NULL semantics only after version/collation/requirements confirmed. PII/KYC use least privilege, encryption/key management, retention and redacted logs; no real sensitive values in notes or experiments.

## Live migration strategy
Expand → migrate/backfill → verify/dual read or write where appropriate → contract after rollback window. First inventory consumers, constraints/indexes, FK dependencies, NULL/default patterns, data anomalies and query plans in authorized read-only environment. Confirm backup/restore, migration lock/online DDL behavior and batch sizing; stage with representative synthetic/redacted data. Instrument consistency, shadow reads, feature flags/rollback. Do not drop legacy columns until consumers removed and checks pass. Use explicit business owner decision. No changes performed.

## Reusable Codex prompt (reconstructed, not exact prior)
> Inspect my existing application source and current migrations read-only. Do not connect to production, run migrations, modify data or make changes. Identify overlapping users fields and their call sites, role/status semantics, constraints, sensitivity and potential dependencies using concrete file references. Distinguish confirmed issues from hypotheses. Propose a backward-compatible expand/migrate/contract sequence, tests, backfill checkpoints, rollback and deployment risks. Wait for my approval before implementing anything. Never print secrets or real KYC data.
