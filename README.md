# CaseFlow

Investigation and Intelligence Management Platform.

CaseFlow is a production-style engineering project designed to demonstrate
full-stack development, distributed systems, application security,
event-driven architecture, and real-time stream processing.

## Technology Stack

### Frontend

- React
- TypeScript
- TanStack Query

### Backend

- Node.js
- NestJS
- PostgreSQL

### Distributed Systems

- Redis
- BullMQ
- Apache Kafka
- Apache Flink
- Kotlin

### Infrastructure

- Docker
- Kubernetes
- GitHub Actions

## Repository Structure

```text
apps/
  web/
  api/
  stream-processor/

packages/
  contracts/
  shared/

infrastructure/
docs/
```

## Engineering Principles

- Modular architecture
- Security by design
- Automated testing
- Explicit architecture decisions
- Observability
- Failure recovery
- Production-oriented engineering

## Getting Started

Use Node 24, pnpm 12.26.0 and a running Docker daemon. From the repository root, run
the following checks with disposable PostgreSQL 17 databases. No local credentials
or existing CaseFlow database are needed.

```sh
pnpm install --frozen-lockfile
pnpm --filter @caseflow/contracts build
pnpm --filter @caseflow/api test
pnpm --filter @caseflow/api test:integration
pnpm --filter @caseflow/api test:e2e
```

See the [TypeORM guide](docs/learning/milestone-5.9-typeorm.md) for local API
configuration, migrations and the read-only comparison with the legacy database.
**Existing databases need a separate adoption review.** The original SQL directory
contains historical experiments, including deliberately failing operations.

## Project Status

Under active development.
