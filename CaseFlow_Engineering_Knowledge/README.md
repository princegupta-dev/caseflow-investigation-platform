# CaseFlow — Engineering Learning Knowledge Repository

**Learner:** Prince Gupta | **Snapshot:** 2026-12-15  
**Project:** [caseflow-investigation-platform](https://github.com/princegupta-dev/caseflow-investigation-platform)

A durable knowledge base for becoming a senior backend/full-stack engineer through one production-style project. This is a learning repository, not a copy of the application source code or an official I4C system.

## Start here
1. [Master learning state](MASTER_LEARNING_STATE.md): upload this to resume in a new chat.
2. [Progress and evidence](10-learning-tracker/PROGRESS.md): what is actually complete.
3. [Mastery matrix](10-learning-tracker/MASTERY.md): topic-by-topic evidence.
4. [Next exact session](00-start-here/NEXT_SESSION.md): the unanswered UUID/BIGINT question.
5. [Revision schedule](10-learning-tracker/REVISION.md): active recall and experiments.
6. [Full curriculum](00-start-here/ROADMAP.md): all 10 phases.
7. [Learning workflow](00-start-here/LEARNING_METHOD.md): reusable coaching prompt and session template.

## Topic index
| Area | Notes |
|---|---|
| Project foundation | [Requirements and monorepo](01-foundation/PROJECT_FOUNDATION.md), [Domain modelling and lifecycle](01-foundation/DOMAIN_MODEL.md) |
| Backend | [Node/NestJS and API design](02-backend/BACKEND.md) |
| Frontend | [React rendering/state](03-frontend/REACT_STATE.md), [Effects, performance, server state](03-frontend/REACT_EFFECTS_AND_QUERY.md) |
| Security | [Application security](04-security/APPLICATION_SECURITY.md), [RBAC and revocation](04-security/RBAC_AND_REVOCATION.md) |
| Database | [Keys and normalization](05-data/NORMALIZATION.md), [Historical modelling and ERD](05-data/HISTORY_AND_ERD.md), [PostgreSQL and Docker](05-data/POSTGRES_AND_DOCKER.md), [Concurrency and indexes](05-data/CONCURRENCY_AND_INDEXES.md), [Live schema review](05-data/LIVE_SCHEMA_REVIEW.md) |
| Distributed systems | [Kafka](06-distributed-systems/KAFKA.md), [Redis and outbox](06-distributed-systems/REDIS_AND_OUTBOX.md) |
| Contracts | [Cross-repo and polyglot APIs](07-integrations/CONTRACTS_AND_INTEGRATIONS.md) |
| Streaming | [Flink and Kotlin](08-stream-processing/FLINK_AND_KOTLIN.md) |
| Production | [Testing and readiness](09-production/PRODUCTION_READINESS.md) |
| Practice | [Lab catalog](11-labs/LABS.md), [Interview questions](10-learning-tracker/INTERVIEW_BANK.md), [Glossary](10-learning-tracker/GLOSSARY.md) |
| History | [Reconstructed session chronology](12-archives/SESSION_ARCHIVE.md), [Learner answer ledger](12-archives/LEARNER_ANSWERS.md), [Source and provenance](12-archives/SOURCES.md) |
| Decisions | [ADR register](13-decisions/ADR_REGISTER.md) |

## Evidence conventions
- **Verified from supplied output**: command result or other artifact appears in the conversation; not a fresh execution.
- **Reported complete**: learner says completed, but no independent inspection.
- **Discussed/design only**: theory or proposed design; not implementation.
- **Reconstructed**: synthesized from accessible history; not a verbatim transcript.
- **Proposed lab**: runnable-style illustration or future task, not recorded as executed.
- **Unknown**: absent or inaccessible. Never infer completion from a lesson or an example.

No topic is marked Mastered without evidence. The original master and original roadmap are preserved byte-for-byte in archives. Not all assistant turns or original example source files are accessible verbatim; the topic notes are reconstructed learning records, not a fabricated full chat export.

## Using Git
Extract the ZIP locally. Prefer a private knowledge repository: it includes personal learning history and a reference to a live work schema (no customer records or credentials). Review the contents before sharing. No remote repository was changed. Keep application code in CaseFlow and cross-link the knowledge base from your private notes. After each session update the tracker, lesson note and next checkpoint; retain old evidence instead of overwriting it.
