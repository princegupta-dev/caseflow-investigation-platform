# Milestone 4 — shared contracts across deployment boundaries

## Key conceptual distinction
TypeScript compile-time shared types prevent drift at build time, not runtime JSON mismatch. TypeScript types erase when compiled. A shared package can be a separate artifact used by many services; deployment server and repository are independent concerns. Frontend browser HTTP requests do not import backend runtime code. Validate untrusted requests and where useful external responses at runtime; use explicit serialization.

### Same repo / same language
Reported CaseFlow package `@caseflow/contracts` exports `InvestigationSummary` used by backend sample and frontend. pnpm workspace links package during development; package build outputs/declarations (depending on configuration) available to both. Exact definition/source unavailable. Example representative only:
```ts
export interface InvestigationSummary {
  id: string;
  title: string;
  status: string;
}
```
Do not assume actual contract fields exactly match this example.

### Different repos / TypeScript
Publish versioned contracts package to private npm/GitHub registry. Each repo pins compatible dependency and upgrades independently; CI publishes immutable version and validates breaking changes. Avoid copying interface manually; don't expose secrets/internal entities in public contracts. Different deployments may use different compatible versions; plan rollout and deprecation.

### Different languages
Use language-neutral source of truth: OpenAPI for HTTP, JSON Schema for event/data structure or Protobuf for compatible binary/gRPC contracts. Generate TS clients/types and Kotlin/Python models; use runtime validators per language. Either contract-first (spec reviewed before code) or code-first (generate spec from annotated API, publish and diff). Both require provider/consumer contract tests, schema versioning, compatibility pipeline. A TypeScript package alone is not portable to Python/Kotlin.

## Illustrative OpenAPI fragment
```yaml
openapi: 3.0.3
info: {title: CaseFlow API, version: 0.1.0}
paths:
  /cases/sample:
    get:
      responses:
        '200':
          description: Sample
          content:
            application/json:
              schema:
                type: object
                required: [id, title]
                properties:
                  id: {type: string}
                  title: {type: string}
```
Illustration only, not exact original API. Adding optional fields often backward compatible, removing field or changing its semantics/type can break consumers. Version where needed, support overlap and contract-test old consumers. 
## Integration production considerations (planned)
Auth (OAuth credentials/keys), TLS, timeouts, bounded retries only for safe/idempotent operations, jitter, rate quotas, circuit breaker/bulkhead, data mapping, errors and pagination, version negotiation, correlation ID and audit. For provider limited to 50 rps, coordinate per-provider budget and queue, avoid retry storm, expose clear failure state; do not silently discard. Tests: mock success/failure/429/timeout/malformed schema, integration sandbox, provider/consumer contracts. 
## Evidence
M4 reported complete, live API use not verified. Learner specifically asked what if repos, servers and stacks differ; options explained, no registry publish or polyglot codegen execution observed. Runtime validation teach-back pending.
