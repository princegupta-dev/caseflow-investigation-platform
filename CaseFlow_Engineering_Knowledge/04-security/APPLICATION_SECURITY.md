# Session 2 — application security

**Evidence:** lesson requested and discussed; learner found lecture less useful than Kafka and requested a short build-experiment prompt; full security practice deferred. No lab execution claimed. This is a reconstructed conceptual record, not a penetration test of a live system. Only use synthetic local apps and authorized environments.

## First principles
CIA: confidentiality (authorized readers), integrity (no unauthorized modification), availability (service remains usable). Authentication establishes identity; authorization determines allowed action/resource; audit records what occurred. Access control is checked server-side every time relevant, not inferred from hidden UI buttons.

- Session cookie: browser holds opaque identifier tied to server-side state. Secure, HttpOnly, SameSite plus appropriate CSRF defense. Server can revoke session; distributed store may be needed.
- JWT: signed claims (e.g. sub, iss, aud, exp); signature detects tampering, not encryption. Verify expected algorithm, issuer, audience, expiry and key. HS uses shared secret; RS uses asymmetric signing and public verification. Token may remain valid after permission changes.
- OAuth2 delegates authorization; OIDC adds identity/authentication via ID token and userinfo. Authorization code + PKCE mitigates intercepted authorization codes. Access and ID tokens have distinct purposes.
- RBAC maps roles to permissions; ABAC evaluates attributes (case assignment, classification, department, action, time). Use resource scope as well as global action permission.
- Service auth: workload identity, scoped client credentials or mTLS; TLS protects transport, mTLS can authenticate both peers. Use least privilege, short-lived credentials, rotation.
- Hash passwords with an appropriate salted slow password hashing scheme (e.g. Argon2id); hashing is not encryption. Encrypt sensitive fields/data in transit and at rest with proper key management. Vault is a secrets manager, not simply a dotenv replacement; avoid logging credentials.

## Common failure scenarios
| Failure | CaseFlow consequence | Defense |
|---|---|---|
| Broken object-level auth (BOLA/IDOR) | Staff reads another case by changing ID | Scope every query/action to authorized resource |
| SQL injection | untrusted filter alters SQL | Parameterized statements, allowlisted identifiers |
| XSS | malicious case text runs in browser | Safe rendering, sanitization when HTML needed, CSP |
| CSRF | cookie-authenticated mutation from unwanted origin | CSRF token/origin checks, cookie policy |
| SSRF | arbitrary provider URL reaches internal network | Restrict destinations/protocols, network egress controls |
| Mass assignment | client supplies privilege-sensitive fields | Explicit schema and allowed fields |
| Leaked permanent token | unauthorized actions persist | Short TTL, rotation/revocation, current authorization, audit and anomaly alert |
| Rate limit abuse | service/provider exhausted | Per-identity and global limits, bounded queues, 429 |
| Dependency compromise | untrusted package executes code | Lockfile, scanning, patching, least-privileged CI |

Audit log actor/action/resource/outcome/time/correlation ID; avoid raw credentials/evidence contents, protect from modification and restrict readers. Encryption and hashing do not prove who actually uploaded a document. Design audit access and retention.

## Earlier suggested minimal Node lab (reconstructed)
Express + jsonwebtoken + helmet + Zod + rate limiter were proposed. Use a local test route with two synthetic users and two different assigned cases. First assert authenticated-but-unassigned request is denied; then add explicit policy check and verify authorized use. Include expired token, input type errors, unexpected privilege field and rate-limit tests. No real target testing; no execution log available.

## Senior interview defence
Why isn't authentication sufficient? Why no permanent token? How revoke permissions when JWT is valid? When prefer sessions vs JWT? Why authz scope cannot be replaced by UUID? How avoid logging secrets? How rotate service credentials without downtime? Explain a concrete denied evidence access test. Full answers need practice; see RBAC note.
