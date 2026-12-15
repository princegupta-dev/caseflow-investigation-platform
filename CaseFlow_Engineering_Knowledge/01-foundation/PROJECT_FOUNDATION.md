# Project foundation — requirements, Git, monorepo

## Domain and architecture
An organization has many investigators and cases. Investigators create/manage investigations, search people/entities, upload evidence, analyze links and timelines. Supervisors assign/review cases; administrators manage users and permissions. Other target functions: notifications, reports and complete audit trail. Use synthetic fixtures and simulated provider data only.

Start with a modular monolith: one deployment and DB transaction boundary, modules for investigations, persons, evidence, users/authorization, audit and integrations. Compare with microservices (independent scaling/deployments but network, failure, observability, distributed transactions) and serverless (operational advantages but cold starts, runtime constraints and state management). Extract services only for measured ownership/scaling needs.

## Monorepo structure (historically reported)
```text
apps/
  web/
  api/
  stream-processor/
packages/
  contracts/
  shared/
infrastructure/
  docker/
  kubernetes/
  scripts/
docs/
  architecture/
```
pnpm workspaces link related packages; root lockfile makes dependency resolution reproducible. `workspace:*` signals local workspace dependency. Prettier makes formatting deterministic; EditorConfig harmonizes editor behavior; ignore local .env/build/dependency artifacts. Git tracks source and migrations, not secrets. CI should run formatting, lint, typecheck and tests; a lockfile is not a security guarantee.

## Evidence: milestone 2
Reported terminal output:
- pnpm 12.26.0; Node 22.23.5 while package engine wanted `>=24 <25` (warning).
- Initial `pnpm format:check` failed for .prettierrc.json, package.json, pnpm-lock.yaml, pnpm-workspace.yaml.
- `pnpm format` rewrote those; subsequent formatting outputs unchanged.
- Attempted push before commit interrupted; then `git commit -m "chore: establish monorepo foundation"` created `d368c9a`; `git push origin main` succeeded (30bdc86..d368c9a).
- Commit: 8 files, 389 insertions, 148 deletions, including .editorconfig/.prettierignore/.prettierrc.json/package.json/pnpm-lock.yaml/pnpm-workspace.yaml. README/.gitignore modified.
- No fresh final format:check or Node version evidence.

## Milestones 3–4
React/Vite TS and NestJS API scaffolds reported completed. Shared package `@caseflow/contracts` with `InvestigationSummary`; API sample `GET /` and `GET /cases/sample` reported. Web last known hardcoded sample; actual HTTP integration not confirmed. No source checkout inspected in this knowledge task.

## Verify next time (not executed here)
```bash
git status --short
git log -1 --oneline
node -v
pnpm -v
pnpm format:check
pnpm -r build
```
Build scripts may differ; read package.json first. Do not claim scripts succeed until actual outputs. Compare the local version required by engines with CI/container image and developer setup.
