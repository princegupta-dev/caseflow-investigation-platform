# Milestone 5.9 — TypeORM and automated migrations

**Starting question** — If the tables in two databases match, can the API make the same
authorization decisions in both? Predict the result for an investigator before reading the
verification record below.

## What changed in CaseFlow

The API remains a NestJS modular monolith. PostgreSQL owns relational integrity. TypeORM maps
the existing design and runs reviewed changes in a separate process. The sample HTTP routes
still use their existing contract. The new read experiment runs without opening an HTTP port
or exposing an authorization endpoint.

| Verification on PostgreSQL 17.12         | Existing `caseflow` | Fresh `caseflow_orm_lab` |
| ---------------------------------------- | ------------------: | -----------------------: |
| Domain tables / columns                  |            15 / 107 |                 15 / 107 |
| Primary / foreign keys                   |             15 / 33 |                  15 / 33 |
| CHECK / UNIQUE constraints               |              20 / 8 |                   20 / 8 |
| Standalone indexes (four partial unique) |                  10 |                       10 |
| Roles / permissions                      |               3 / 9 |                    3 / 9 |
| Active role-permission grants            |               **0** |                   **11** |

The public schema dumps matched after normalization. Both the source and compiled
`migration:generate --check` comparisons found zero changes in a freshly migrated database.
The extra history table and its sequence belong to TypeORM.

**Adoption is pending.** The original 003 created `ADMINISTRATOR`. Script 015 joins on
`ADMIN`, so two mappings would disappear and its expected-count assertion would fail.
The current database has zero mapping rows. That observation is consistent with a rolled-back
015, but does not prove how it got there. The baseline leaves data alone. The separate fresh
seed uses `ADMINISTRATOR` and grants investigator 4, supervisor 5 and administrator 2 permissions.
Granting those permissions on an existing system would change access. That requires a separate
decision even after schema equivalence is proven.

## Reproduce the checks

Use Node 24, pnpm 12.26.0, Bash, OpenSSL, Docker and the `postgres:17-alpine` image.
Start at the repository root.

```sh
pnpm install --frozen-lockfile
pnpm --filter @caseflow/contracts build
cd apps/api
pnpm run test
pnpm run lint
pnpm run typecheck
pnpm run build
pnpm run test:integration
pnpm run test:e2e
```

Each database suite starts a new container with a random login, random password, ephemeral
storage and a dynamically allocated loopback port. The launcher overrides the application's
database settings. The test helper checks the target before connecting. Synthetic rows live
only there. The migration suite uses a second database for the empty-schema experiment.
The launcher stops only the container ID it created. A hard kill may leave a lab running,
so check the ID and port before cleaning up. Never remove the project's persistent volume.

To compare against the **local manually migrated** `caseflow-postgres` container, run
`pnpm run db:verify` from `apps/api`. This rebuilds the API and migrates a separate
`caseflow_orm_lab` container. It uses PostgreSQL 17's own `pg_dump` in each container,
compares schema-only dumps of `public`, and displays reference counts. The original server
receives only read-only dump and count operations. No existing database is a fallback test
target. A missing container, dump failure or schema difference fails verification.

The comparison ignores ownership, ACLs, dump version headers, random psql restriction tokens
and the lab history table and sequence. It retains SQL for defaults, constraints, index
expressions and predicates. A successful exit certifies this schema comparison only. Separately
review permissions, extensions, data, other schemas and privileges. For an adoption comparison
use the release containing exactly these two migrations, before any later schema changes.

### Run the API against a lab you control

Use a fresh terminal in `apps/api`. The following example uses an in-memory Docker container
on a separate port. Keep the same terminal for the remaining commands. If startup fails,
stop and resolve the port or Docker error first.

```sh
export DB_HOST=127.0.0.1 DB_PORT=55432 DB_NAME=caseflow_orm_lab
export DB_USERNAME=caseflow_lab DB_SSL=false
DB_PASSWORD="$(openssl rand -hex 24)"
export DB_PASSWORD
lab="$(POSTGRES_PASSWORD="$DB_PASSWORD" docker run --detach --rm \
  --tmpfs /var/lib/postgresql/data -p "127.0.0.1:$DB_PORT:5432" \
  -e POSTGRES_PASSWORD -e POSTGRES_USER="$DB_USERNAME" -e POSTGRES_DB="$DB_NAME" \
  postgres:17-alpine)"
docker exec "$lab" pg_isready -h 127.0.0.1 -U "$DB_USERNAME" -d "$DB_NAME"
```

Wait for `accepting connections` by repeating the last command. Use the lab only.

```sh
pnpm run migration:show
pnpm run migration:run
pnpm run migration:run
pnpm run db:probe
pnpm run start:dev
```

Expect two pending entries, two applied entries, no pending migrations on the second run,
and four investigator permissions. Stop the API with Ctrl+C. Keep this lab for the exercises.
Finish with `docker stop "$lab"` and `unset DB_PASSWORD`. This intentionally discards the
temporary lab.

For a persistent developer-owned database, copy `.env.example` to an ignored `apps/api/.env`
only if that file is absent. Set the five required `DB_*` values for the intended host, port,
user, password and database. The API port defaults to 3000. Process variables override file
values. `infrastructure/docker/.env` configures a different container and is never read by
the API. Never check in populated files. Changing a container's initialization variables
does not rotate an existing database password.

## Trace one query

```mermaid
flowchart LR
  N[Nest application context] --> Q[RoleQueries]
  Q --> R[Injected repositories]
  R --> M[EntityManager and QueryBuilder]
  M --> D[TypeORM DataSource]
  D --> P[pg pool]
  P --> S[(PostgreSQL 17)]
  C[databaseOptions] --> N
  C --> J[Dedicated migration process]
  J --> E[MigrationExecutor and QueryRunner]
  E --> S
```

A driver such as `pg` manages PostgreSQL connections, parameter binding, protocol messages
and conversion of wire values. An ORM adds a mapping between object properties and relational
columns. It builds SQL, tracks the mapping of joined rows back to identities and constructs
objects. Neither layer decides which investigator is allowed to act on a case.

1. Importing an entity executes decorators. They record table, column, key, relation and
   index metadata. At initialization TypeORM resolves the registered classes into metadata,
   validates relationships and creates the PostgreSQL pool. Explicit column types keep this
   reliable even under a TypeScript transformer without inferred design types.
2. Nest's `forRootAsync` builds the connection from the same options as the standalone
   [DataSource](../../apps/api/src/database/data-source.ts). `forFeature` creates provider
   tokens for the two repositories the query service uses. No second application pool is
   initialized by the CLI export.
3. A `Repository<Role>` restricts common operations to one mapped entity. The
   `EntityManager` can operate across entities. A `QueryRunner` owns a specific connection.
   Inside a transaction, use the supplied manager or `manager.getRepository(...)`.
   A global repository can borrow a different connection and commit independently.
4. [RoleQueries](../../apps/api/src/database/role.queries.ts) binds a role code with
   `findOneBy({ code })`. Its second query joins grants to roles and permissions, filters
   `revoked_at IS NULL`, orders the codes and returns a narrow raw projection. TypeORM
   converts the named parameter to a driver placeholder and a separate value. Do not
   concatenate values. Dynamic column names and sort directions need an allowlist.
5. `getRawMany` returns projected values without hydrating entity graphs. `findOneBy`
   returns a mapped entity or null. `create` constructs an object in memory. `insert`
   submits an insert. `save` can perform reads before choosing an insert or update.
   Inspect SQL and affected rows when write semantics matter.

**Active Record vs Data Mapper.** An Active Record object could extend `BaseEntity`
and call `role.save()`. Here plain entity classes describe storage. Injected repositories
perform I/O. This keeps authorization, workflow decisions and transaction boundaries visible
in application code. Building another generic repository on top would hide operations such
as projections and partial updates without solving a current problem.

**N+1 experiment.** Fetching 100 roles and then loading grants in a loop costs 101 statements.
Moving the loop into `Promise.all` still sends 101 statements and can exhaust the pool.
For a list, select role and permission codes in one join or fetch a page of role IDs and
load their grants in one batched query. A join across several collections can multiply rows
and distort pagination. Measure statements, rows and transferred bytes. The probe deliberately
demonstrates two fixed queries for a single role. No relation is eager or lazy.

## Mapping decisions and failure modes

```mermaid
erDiagram
  USERS ||--o{ USER_ROLES : receives
  ROLES ||--o{ USER_ROLES : grants
  ROLES ||--o{ ROLE_PERMISSIONS : carries
  PERMISSIONS ||--o{ ROLE_PERMISSIONS : defines
  USERS ||--o{ INVESTIGATIONS : creates
  INVESTIGATIONS ||--o{ INVESTIGATION_ASSIGNMENTS : retains
  INVESTIGATIONS ||--o{ INVESTIGATION_STATUS_HISTORY : records
  INVESTIGATIONS ||--o{ INVESTIGATION_PERSONS : includes
  PERSONS ||--o{ INVESTIGATION_PERSONS : appears
  INVESTIGATION_PERSONS ||--o{ INVESTIGATION_PERSON_ROLES : classifies
  INVESTIGATION_PERSONS ||--o{ PERSON_RELATIONSHIPS : source
  INVESTIGATION_PERSONS ||--o{ PERSON_RELATIONSHIPS : target
  INVESTIGATIONS ||--o{ EVIDENCE : contains
  EVIDENCE ||--o{ EVIDENCE_CUSTODY_EVENTS : records
  EVIDENCE ||--o{ RELATIONSHIP_EVIDENCE : supports
  PERSON_RELATIONSHIPS ||--o{ RELATIONSHIP_EVIDENCE : links
```

The diagram omits additional actor links for readability. All 33 foreign keys use
`ON DELETE RESTRICT`. No entity opts into ORM cascades. SQL deletion policies apply to all
clients. ORM cascades affect which additional statements an ORM operation may issue.

| Choice and rationale       | Mechanism                                                                                                                                                                                   | Alternative and production hazard                                                                                                                                                                            |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Keep existing identifiers  | Thirteen tables use generated UUIDs with PostgreSQL's `gen_random_uuid()`. The two remaining tables have composite primary keys. Generated metadata and named keys match introspection.     | Installing UUID extensions on every startup would require extra privileges. The driver uses the `pgcrypto` generator spelling with extension installation disabled. PostgreSQL 17 supplies the function.     |
| Keep assignment history    | Each grant or assignment has its own identity. A partial unique index applies only to open intervals. A check requires complete revocation or end metadata.                                 | An implicit many-to-many junction cannot describe who revoked a grant or why. Reusing its row erases history. Two writers can both pass an application-only existence check.                                 |
| Preserve email reuse       | `@DeleteDateColumn` sets a default read filter. A handwritten unique expression index enforces `LOWER(email)` where the row is live. Its decorator disables index synchronization.          | A composite unique key with a nullable deletion date can accept two active copies. Restoring an old user after reuse can fail. Audit queries must explicitly include deleted identities, including on joins. |
| Retain investigation scope | Both relationship endpoints reference the pair of investigation and participant. Both evidence links use investigation plus object ID. Explicit join columns share the investigation key.   | Two independent single-ID checks would admit an otherwise valid person or exhibit from another case. A global UUID does not prove case membership.                                                           |
| Preserve value semantics   | `BIGINT` stays a decimal string, `BYTEA` a Buffer, `DATE` a calendar string and `TIMESTAMPTZ` a Date. Use `BigInt(value)` for arithmetic and serialize back to a string.                    | Numbers lose precision above the safe integer limit. Calendar dates can shift with a timezone. JS Date loses sub-millisecond precision. Use a stable secondary sort key for ties.                            |
| Retain database defaults   | Plain version and update columns preserve defaults. Changes to `updated_at` and `version` require explicit writes.                                                                          | Automatic version increments or timestamp decorators would add behavior absent from the SQL. A version value alone does not prevent stale writes.                                                            |
| Keep pools bounded         | One application pool has a maximum of 10 connections and a 5-second connection timeout. Startup validates required fields, ports and TLS mode. Null and undefined repository filters throw. | Ten replicas can consume 100 connections before jobs and admin access. A connection timeout does not bound statement duration. Use server limits and budget capacity per deployment.                         |

A named `CHECK` validates row shape. Cross-row custody continuity, authorization and enforced
append-only history remain separate concerns. No such guarantee follows from an entity name.

## Versioned migrations

From `apps/api`, choose the command for the intended action. The create and generate paths
are examples for two different candidate changes. Always use a fresh name and chronological
timestamp. Only run write commands against an approved target.

| Action                               | TypeScript development                                       | JavaScript after `pnpm run build`                                  |
| ------------------------------------ | ------------------------------------------------------------ | ------------------------------------------------------------------ |
| Create a skeleton                    | `pnpm run migration:create src/database/migrations/Example`  | `pnpm run migration:create:prod dist/database/migrations/Example`  |
| Generate a diff                      | `pnpm run migration:generate src/database/migrations/Change` | `pnpm run migration:generate:prod dist/database/migrations/Change` |
| Read status                          | `pnpm run migration:show`                                    | `pnpm run migration:show:prod`                                     |
| Apply pending                        | `pnpm run migration:run`                                     | `pnpm run migration:run:prod`                                      |
| Undo the latest reversible migration | `pnpm run migration:revert`                                  | `pnpm run migration:revert:prod`                                   |

Development uses `tsx` with the ESM CLI. The build emits JavaScript under `dist/database`.
The migration glob resolves from the options file and selects its runtime extension. This
avoids loading source and compiled copies together. Keep imports of `MigrationInterface` and
`QueryRunner` type-only in TypeScript migrations, including generated skeletons. A build
replaces `dist`. Use JavaScript generation only to inspect an artifact in a throwaway copy.
Author, review and version the corresponding TypeScript before release. Never generate changes
on a deployment host.

### Why the baseline is handwritten

The 25 original SQL files remain in [database/migrations](../../apps/api/database/migrations).
The old `run-sql.sh` targets the existing database. Do not loop over those files. For example,
002 has an inconsistent insert column count, 005 and 006 deliberately violate constraints,
011 attempts a deletion, and 020 creates synthetic records.

- [BaselineSchema1798675200000](../../apps/api/src/database/migrations/1798675200000-BaselineSchema.ts)
  embeds 001, 013, 017–019 and 021–025 in dependency order. The outer SQL transactions are
  removed. It does not read mutable files or import current entity definitions. A test compares
  the captured statements to those ten originals.
- [RequiredRbac1798675200001](../../apps/api/src/database/migrations/1798675200001-RequiredRbac.ts)
  embeds the reviewed reference rows from 003, 014 and corrected 015. It locks the reference
  tables against concurrent writes, checks that they are empty and verifies 11 grants. Blind
  upserts can restore revoked permissions or conceal an inconsistent seed.
- Both migrations reject destructive `down` operations. Erasing assignments, evidence or
  roles after people have used them is unsafe. Use a reviewed forward correction or a tested
  recovery plan. Reversibility is tested on a disposable change only.

TypeORM compares metadata with the catalog when generating a migration. It cannot infer a
business rename, a data transformation or the meaning of an index expression. In a lab,
adding an unmapped `roles.lab_only` column made **both generators propose dropping it**.
Review both directions, lock costs and expected data volumes. Use handwritten SQL for
functional indexes, complex constraints and reference changes. Run
`pnpm run migration:generate src/database/migrations/Drift --check` to check for drift
without writing a file. A zero diff cannot prove every constraint expression or predicate is
correct. That is why the dump comparison and negative database tests also exist.

Automatic synchronization would apply a similar comparison at application startup without
the same review and history. Shared options hard-disable `synchronize`, `dropSchema`,
`migrationsRun` and extension installation. TypeORM's ledger tracks class names, timestamps
and insertion order. It has no checksum for the body of an applied migration. Never edit or
rename one. Review immutable release artifacts and add a new migration for every correction.

### Execution and failure boundaries

```mermaid
sequenceDiagram
  participant CI as Release job
  participant R as Migration runner
  participant P as PostgreSQL
  participant A as API replicas
  CI->>R: Start one compiled job
  R->>P: BEGIN and try transaction advisory lock
  alt Lock unavailable or history diverges
    R->>P: ROLLBACK
    R-->>CI: Exit with failure
  else Valid history
    R->>P: Execute each pending up and record its name
    alt All succeed
      R->>P: COMMIT and release lock
      R-->>CI: Report applied names
      CI->>A: Roll out compatible API
    else SQL or validation fails
      R->>P: ROLLBACK and release lock
      R-->>CI: Block rollout
    end
  end
```

[The runner](../../apps/api/src/database/migration-runner.ts) puts TypeORM's
`MigrationExecutor` on the transaction's own query runner. The lock, history table creation,
SQL and ledger entries share one PostgreSQL connection. A second cooperating writer fails
fast. The first write refuses public tables without tracked history. A mismatched or
out-of-order release stops before application DDL. Status uses a read-only, repeatable-read
transaction and separate history queries because the built-in TypeORM 0.3.31
`showMigrations()` can create its ledger. Status alone cannot detect schema drift.

| Mode             | Commit boundary                  | Failure and trade-off                                                                                       |
| ---------------- | -------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `all` (CaseFlow) | Entire pending batch             | An error rolls back transactional DDL, DML and ledger changes together. Locks can last for the whole batch. |
| `each`           | Normally one migration at a time | Earlier migrations survive a later failure. Design every intermediate state to be deployable.               |
| `none`           | No automatic wrapping by default | Partial work may persist without a ledger entry. Reconcile explicitly before retrying.                      |

The current runner always wraps the batch and accepts no mode overrides or fake flags.
PostgreSQL forbids `CREATE INDEX CONCURRENTLY` inside this transaction. Such an operation
requires a separately reviewed nontransactional strategy with serialization across commits,
inspection of invalid indexes and retry instructions. Changing just the TypeORM setting
would leave the outer transaction in place. Sequence values can have gaps after rollback.
A database rollback cannot undo network calls, file writes or a published message.

## Adopting a manually migrated environment

**Stop at verification unless the owner approves an explicit adoption plan.** Never apply
the full baseline to a populated database or use a blanket fake run. Marking a migration
as executed adds a ledger entry without applying its SQL. A missing permission grant can
therefore remain missing indefinitely.

1. Identify the exact server, database, schema, owner, deployed release and pending migration
   names. Check for existing migration tools or ledgers. Freeze competing schema changes.
   Arrange a restorable backup and rehearse recovery on an isolated clone.
2. Build a clean lab at the baseline release. Compare normalized schema dumps as above. Check
   privileges and extensions separately. Investigate every difference. For another environment
   adapt the read-only comparison to that approved target. Never repoint the test launcher.
3. Compare the role and permission codes, names, descriptions, active pairs and revocation
   history using natural keys. Fresh UUIDs and timestamps differ. Inspect these read-only
   queries on the approved clone or with a read-only account.

   ```sql
   SELECT code, name, description FROM public.roles ORDER BY code;
   SELECT code, name, description FROM public.permissions ORDER BY code;
   SELECT r.code AS role_code, p.code AS permission_code,
          count(*) FILTER (WHERE rp.revoked_at IS NULL) AS active,
          count(*) FILTER (WHERE rp.revoked_at IS NOT NULL) AS revoked
   FROM public.role_permissions rp
   JOIN public.roles r ON r.id = rp.role_id
   JOIN public.permissions p ON p.id = rp.permission_id
   GROUP BY r.code, p.code ORDER BY r.code, p.code;
   ```

4. **Current decision** — the schema compares equal but the grant sets differ. Preserve the
   existing data. Review whether the missing grants are intentional. If changes are desired,
   obtain approval for the exact data changes, rehearse an audited reconciliation preserving
   IDs and history, and verify again. Do not replay the empty-database seed. Do not treat
   zero grants as permission to assign eleven.
5. Only after verification and explicit approval for each history entry, use a one-off,
   reviewed adoption DataSource that registers **only** the approved, already-equivalent
   migration classes. Use the same schema and `caseflow_migrations` name. Inspect its names
   on the clone first. The TypeORM fake option applies to **all pending classes in that
   DataSource**. Never point it at the normal migration glob. If only schema is approved,
   restrict it to the baseline class and block subsequent rollout until reference adoption
   is resolved. For completely empty reference tables the ordinary reference migration
   can instead run with separate write approval.
6. Under exclusive deployment control, repeat the approved procedure for the exact target.
   Recheck history order, dumps, grants and the read probe. Record the operator, artifacts,
   target, evidence and approvals. Resume deployments only when the expected state is proven.

No adoption action is wired into normal scripts. No migration has been faked for this milestone.

## Operating a release

Build and test one artifact with the lockfile. Package `apps/api/package.json`, compiled
`dist` including migrations, and production dependencies. Give the migration process a
dedicated schema-owner credential. Use separate API credentials with only required data
privileges. Protect `public` from untrusted object creation. Set `NODE_ENV=production` and
`DB_SSL=true` with a trusted CA and matching server hostname. The local plaintext example
is for loopback labs. Inject secrets at runtime. Never bake the Compose bootstrap account or
a populated environment file into the image.

A CI stage or Kubernetes Job runs `node dist/database/migrate.js run` from the API directory.
Wait for success before deployment. Serialize releases per database. A transaction lock
protects competing instances of this runner, including retries, but does not coordinate
unrelated SQL clients. Inspect exit status and history after any ambiguous failure.
The API starts separately with `node dist/main.js`. Never attach the job to every pod as
an init container. For a future release, replace the job name and image placeholder in
this template, pin the image by digest and provision the secret separately.

```yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: caseflow-migrate-release-id
spec:
  completions: 1
  parallelism: 1
  backoffLimit: 0
  activeDeadlineSeconds: 300
  template:
    spec:
      restartPolicy: Never
      automountServiceAccountToken: false
      containers:
        - name: migrate
          image: registry.example/caseflow-api:release-id
          command: ['node', 'dist/database/migrate.js', 'run']
          env:
            - name: NODE_ENV
              value: production
            - name: DB_SSL
              value: 'true'
          envFrom:
            - secretRef:
                name: caseflow-migrator
```

| Symptom                                    | Response                                                                                                                                            |
| ------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| A second runner cannot acquire the lock    | Keep the release blocked. Identify the first job, wait for its result, then inspect history.                                                        |
| DDL waits behind a long transaction        | The runner sets a five-second lock timeout. Inspect blockers and schedule a safer window. A statement can still run longer once it acquires a lock. |
| A check fails halfway through the batch    | Verify rollback in the ledger and catalog. Reproduce with synthetic rows, review the failed assumption and repair the rollout plan.                 |
| Connection dies just after COMMIT          | The client cannot infer the outcome from the disconnect. Read history and verify objects before retrying.                                           |
| API rollback still needs a previous column | Keep both schema versions compatible through the rollback window. A destructive down migration may lose newer writes.                               |

### Zero-downtime exercise

Suppose a future release needs `display_name` in place of `full_name`. A direct rename
breaks old pods during a rolling deployment. Sketch an expand-and-contract rollout.

1. **Expand.** Add a nullable column in a short migration. Keep existing constraints.
2. **Bridge.** Deploy readers that tolerate missing new values and writers that maintain
   both columns in the same transaction. Drain old writers or arrange a compatible bridge.
3. **Backfill.** Update bounded, restartable batches outside the long schema transaction.
   Monitor lock waits, replication lag and row counts. Reconcile concurrent writes and
   verify that names agree.
4. **Switch.** Move reads to the verified column. Validate required constraints before
   tightening nullability. Observe performance and preserve a compatible rollback path.
5. **Contract.** Remove old dependencies only after every consumer and rollback release has
   aged out. Plan lock acquisition and recovery separately. No rename is part of this change.

## Experiments and interview defence

Use only the disposable lab. Predict the observation and explain any disagreement.

1. **Read the ledger.** Run `pnpm run migration:show` before and after a second
   `migration:run`. Inspect the rows with
   `docker exec "$lab" psql -U "$DB_USERNAME" -d "$DB_NAME" -c 'SELECT * FROM caseflow_migrations ORDER BY id'`.
   Explain why editing an applied migration would not schedule another run.
2. **See a rollback.** Run `pnpm run test:integration` and inspect
   [the lifecycle tests](../../apps/api/test/migrations.integration-spec.ts). Predict the
   remaining schema and ledger after the second migration violates a NOT NULL constraint.
   Explain why failing after the first migration's DDL is a stronger test than failing on entry.
3. **Measure history.** Extend [the domain tests](../../apps/api/test/domain.integration-spec.ts)
   with a role grant to a soft-deleted staff member. Compare a plain join to a query with
   `.withDeleted()` before joining. Explain which data belongs in an audit view.
4. **Measure query cost.** With synthetic data, compare a loop of single-role lookups,
   a batched query and a join. Inspect `getQueryAndParameters()` locally. Use
   `EXPLAIN (ANALYZE, BUFFERS)` for the SELECT only. Record statements, rows and time.
   Explain when a sequential scan is reasonable even with an index.
5. **Review generation.** In a scratch checkout and lab, add an unmapped nullable column
   to a disposable table mapped by the ORM. Run generation with `--dryrun`. Identify
   any destructive statement, explain it and leave it unapplied.

### Questions to answer without notes

- Why can schema equality, zero generated SQL and a complete migration ledger coexist with incorrect access?
- Which invariant would be lost by changing the relationship endpoints to single-column person foreign keys?
- When can a global repository escape an open transaction, and how could a test detect it?
- What prevents two simultaneous active grants? How does that differ from authorizing a grant?
- Why might a revoked grant and a soft-deleted actor both need to appear in the same audit query?
- How would you recover if a migration job timed out while PostgreSQL was committing?
- How would you introduce a concurrent index build without weakening serialization or guessing its outcome?
- What proof would you require before allowing an operator to record just the baseline as applied?

### References

For version-specific behavior, inspect the pinned TypeORM 0.3.31 implementation in
`node_modules/typeorm/migration/MigrationExecutor.js` alongside the
[TypeORM migration settings](https://typeorm.io/docs/migrations/setup/) and
[transaction and fake-run options](https://typeorm.io/docs/migrations/faking/).
See the PostgreSQL 17 manuals for [schema dumps](https://www.postgresql.org/docs/17/app-pgdump.html),
[advisory locks](https://www.postgresql.org/docs/17/explicit-locking.html) and
[concurrent index builds](https://www.postgresql.org/docs/17/sql-createindex.html).
The [Kubernetes Job documentation](https://kubernetes.io/docs/concepts/workloads/controllers/job/)
covers completion and retry behavior.
