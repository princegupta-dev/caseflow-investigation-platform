# Backend engineering (skeleton stage)

NestJS backend and TS shared contract scaffold are user-reported, not reviewed. Full API work remains pending. The following is a reconstructed concept/roadmap note, not a claim that each topic was taught or implemented.

- Controller receives HTTP request; DTO/schema validates input; guard authorizes; service coordinates domain use case; repository persists; interceptor can add cross-cutting observability; exception filter maps domain errors to HTTP.
- Node.js event loop coordinates callbacks/promises and I/O; asynchronous does not mean CPU parallelism. Blocking JS harms all concurrent requests on that event loop. libuv handles many native asynchronous operations and a worker pool for selected tasks; worker threads are a choice for CPU-heavy JavaScript.
- Dependency injection: a service receives its dependency (e.g. repository) rather than creating it internally; enables substitution and test isolation.
- API errors: validation 400 or 422 per contract; 401 for missing/invalid authentication, 403 for forbidden, 404 when appropriate (including deliberate concealment policy), 409 for conflicting state, 429 rate limit. Do not expose sensitive internals.
- Use request correlation IDs, structured logs and access-controlled audit trail. Never dump auth tokens or sensitive evidence in logs.
- Design future endpoints around cases, status transitions, evidence metadata, assignments and searches; use stable pagination order.

## Proposed exercise (not implemented)
Create a status transition endpoint that accepts an expected version, checks business rules and authorization, uses DB transaction history, returns 409 when competing state transition wins. Test invalid transition, invalid input, unauthorized user, duplicate retry, rollback. Then draw the request path through Nest components and explain where a failing dependency is handled.
