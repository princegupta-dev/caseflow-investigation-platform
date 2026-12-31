# **Milestone 5.9 — TypeORM Integration and Automated Migrations**

**Project:** [CaseFlow Investigation Platform](https://github.com/princegupta-dev/caseflow-investigation-platform?utm_source=chatgpt.com)

**Estimated duration:** 3–4 hours, including implementation and experiments.

Until now, we have been designing our database from an engineering perspective rather than allowing an ORM to make architectural decisions for us.

Now we will connect our NestJS application to PostgreSQL and establish a controlled mechanism for evolving the database throughout the lifetime of CaseFlow.

## **1. What we will learn**

| Concept                   | Practical implementation                              |
| ------------------------- | ----------------------------------------------------- |
| Object-relational mapping | Map TypeScript classes to PostgreSQL tables           |
| Database drivers          | Understand how Node.js communicates with PostgreSQL   |
| Data Mapper pattern       | Separate business objects from persistence operations |
| Active Record pattern     | Understand why we are not choosing it                 |
| TypeORM DataSource        | Configure database connectivity                       |
| Repository pattern        | Perform database operations                           |
| Entity relationships      | Map associations between tables                       |
| Query Builder             | Construct complex SQL queries                         |
| N+1 problem               | Understand inefficient ORM queries                    |
| Database migrations       | Maintain version-controlled schema changes            |
| Migration baselining      | Integrate an ORM into an existing database            |
| Schema synchronization    | Understand its production risks                       |
| Automated migrations      | Establish a repeatable deployment process             |

## **CaseFlow engineering progress**

5.1–5.3 — Domain modelling, keys and normalization

Covered

5.4 — PostgreSQL with Docker

Verified

5.5 — Identity and RBAC schema

Practised

5.6 — Permissions and role mapping

Covered

5.7 — Investigations and state machines

Covered

5.8 — Persons, relationships and evidence

Covered

**5.9 — TypeORM and migrations**

Current

5.10 — Connection pooling and transactions

Upcoming

I am distinguishing topics we have covered from implementation that you have actually verified.

# **Part 1 — Understanding ORM from first principles**

## **2. Why do we need an ORM?**

Imagine TypeORM does not exist.

To retrieve an investigation from PostgreSQL, we could use the `pg` library directly.

```typescript
const result = await pool.query('SELECT * FROM investigations WHERE id = $1', [investigationId]);

const investigation = result.rows[0];
```

This is perfectly valid.

But imagine our application grows to:

- 40 database tables.
- 100 REST APIs.
- Complex relationships.
- Hundreds of database queries.
- Multiple engineers working on the same codebase.

We need to repeatedly handle SQL construction, parameter binding, mapping columns to objects, relationships and persistence operations.

An ORM provides an abstraction for many of these operations.

```typescript
const investigation = await investigationRepository.findOneBy({
  id: investigationId,
});
```

Internally, TypeORM still generates SQL and communicates with PostgreSQL.

**An ORM does not replace SQL. It provides a programmatic abstraction over SQL and database persistence.**

## **3. What happens internally?**

**NestJS Controller**

Receives HTTP request

**Application Service**

Authorization and business rules

**TypeORM Repository**

Entity metadata and query construction

**DataSource / EntityManager**

Database configuration and execution

**pg Driver and Connection Pool**

PostgreSQL wire protocol over a connection

**PostgreSQL**

Query planning, indexes, MVCC and storage

TypeORM uses metadata from entity decorators to construct queries and map database results to JavaScript objects.

PostgreSQL remains responsible for:

- Transactions.
- Constraints.
- Indexes.
- Locking.
- Query planning.
- Durability.
- Referential integrity.

This distinction is important because the ORM cannot compensate for a poorly designed database.

## **4. Active Record vs Data Mapper**

TypeORM supports both architectural patterns.

### **Active Record**

The entity itself knows how to persist its data.

```typescript
@Entity()
export class User extends BaseEntity {
  @PrimaryGeneratedColumn()
  id!: number;

  @Column()
  email!: string;
}
```

Usage:

```typescript
const user = new User();

user.email = 'investigator@example.test';

await user.save();
```

Here, the user object is responsible for saving itself.

### **Data Mapper**

A separate repository handles persistence.

```typescript
const user = userRepository.create({
  email: 'investigator@example.test',
});

await userRepository.save(user);
```

| Active Record                  | Data Mapper                                           |
| ------------------------------ | ----------------------------------------------------- |
| Entity manages persistence     | Repository manages persistence                        |
| Simpler for small applications | Better separation for complex applications            |
| Entity coupled to ORM behavior | Business operations can be separated from persistence |
| Convenient for simple CRUD     | Better suited to explicit service boundaries          |

**Our decision: Data Mapper.**

CaseFlow will contain complex workflows involving authorization, investigations, evidence, audit logs and Kafka events.

We want services to coordinate these operations rather than placing persistence responsibilities inside every entity.

Note that TypeORM-decorated persistence entities are still coupled to TypeORM metadata. If our domain becomes sufficiently complex, we can introduce separate, framework-independent domain models.

# **Part 2 — Database migration architecture**

## **5. Why do we need migrations if TypeORM has already mapped our entities?**

Suppose today our database contains:

```sql
CREATE TABLE users (
    id UUID PRIMARY KEY,
    email VARCHAR(255) NOT NULL
);
```

Tomorrow, we introduce a new column:

```typescript
@Column({ nullable: true })
phoneNumber?: string;
```

Changing the TypeScript class does not automatically change the PostgreSQL table.

We have three possible approaches.

| Approach                                       | Production suitability                     |
| ---------------------------------------------- | ------------------------------------------ |
| Manually execute `ALTER TABLE` on every server | Poor                                       |
| Enable TypeORM `synchronize: true`             | Unsafe for an existing production database |
| Version-controlled migrations                  | Recommended                                |

A migration represents a controlled change to the database schema.

```typescript
export class AddPhoneNumber implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE users
      ADD COLUMN phone_number VARCHAR(15)
    `);
  }

  async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      ALTER TABLE users
      DROP COLUMN phone_number
    `);
  }
}
```

- `up()` applies the change.
- `down()` attempts to reverse the change.

TypeORM recommends disabling automatic schema synchronization when managing databases through migrations.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://typeorm.io&sz=32)

TypeORM+1

## **6. How does TypeORM know which migrations have already executed?**

TypeORM maintains a migration history table inside PostgreSQL.

We will name it `typeorm_migrations`.

### **Migration execution simulator**

Executed migrations

# **2**

Pending migrations

# **2**

| Migration                   | Status   |
| --------------------------- | -------- |
| BaselineSchema<br>T1        | Executed |
| SeedRBACReferenceData<br>T2 | Executed |
| AddActiveUsersIndex<br>T3   | Pending  |
| FutureSchemaChange<br>T4    | Pending  |

Run pending migrationsReset experimentIllustrative simulation; no changes are made to your actual database.

When we execute `migration:run`, TypeORM loads migration classes, checks its migration history and executes the pending migrations in timestamp order.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://typeorm.io&sz=32)

TypeORM

This gives us something similar to Git versioning for database schema changes.

However, Git can restore a previous source file. A database rollback cannot necessarily restore deleted business data.

That is an important difference.

# **Part 3 — Engineering implementation**

## **Challenge 5.9.1 — Install and configure TypeORM**

From the CaseFlow repository root:

```bash
cd apps/api

pnpm add @nestjs/typeorm typeorm@0.3 pg dotenv
```

We are deliberately using the TypeORM 0.3 API family for this implementation. Verify compatibility with your existing NestJS dependencies during installation.

### **Understand every dependency**

| Package           | Responsibility                                                      |
| ----------------- | ------------------------------------------------------------------- |
| `typeorm`         | ORM, entities, repositories, query building and migration execution |
| `@nestjs/typeorm` | Integration with NestJS dependency injection                        |
| `pg`              | PostgreSQL database driver                                          |
| `dotenv`          | Local environment-variable loading                                  |

### **Architecture**

Extend our existing project structure:

```plaintext
caseflow-investigation-platform/
├── apps/
│   ├── api/
│   │   ├── database/
│   │   │   ├── migrations/       # Previous SQL migrations
│   │   │   └── run-sql.sh
│   │   ├── src/
│   │   │   ├── database/
│   │   │   │   ├── migrations/
│   │   │   │   ├── data-source.ts
│   │   │   │   └── database.options.ts
│   │   │   ├── users/
│   │   │   │   └── user.entity.ts
│   │   │   └── app.module.ts
│   │   ├── .env
│   │   └── .env.example
│   └── web/
├── packages/
│   └── contracts/
└── infrastructure/
    └── docker/
```

Do not delete our previously written SQL migrations.

They represent engineering decisions and valuable schema history.

## **Challenge 5.9.2 — Safely introduce TypeORM into our existing database**

This is a particularly important senior-level engineering problem.

We have already designed tables using SQL migrations. Therefore, our schema may exist without TypeORM knowing anything about its history.

If we blindly run a TypeORM migration that creates these same tables, PostgreSQL will reject it.

```plaintext
ERROR: relation "users" already exists
```

### **The concept: Migration baselining**

A baseline represents the starting schema from which a new migration system takes responsibility.

**Previous engineering work**

SQL migrations 001–025: Identity, RBAC, investigations, persons and evidence

**TypeORM baseline migration**

Reproduces the reviewed existing schema

**Future TypeORM migrations**

Incremental, version-controlled database changes

### **Create a separate laboratory database**

We will preserve your existing `caseflow` database and establish the new migration process against a separate database.

```bash
docker exec -it caseflow-postgres \
  psql -U caseflow_user -d caseflow
```

Execute once:

```sql
CREATE DATABASE caseflow_orm_lab;
```

Verify:

```sql
\l
```

Exit:

```sql
\q
```

We now have:

| Database           | Purpose                                          |
| ------------------ | ------------------------------------------------ |
| `caseflow`         | Preserve previous implementation and experiments |
| `caseflow_orm_lab` | Verify the TypeORM migration process             |

Once we prove that the new migration pipeline reproduces the existing schema correctly, we can plan the cutover without losing existing data.

## **Challenge 5.9.3 — Environment configuration**

Inside `apps/api/.env`:

```env
DB_HOST=127.0.0.1
DB_PORT=5432
DB_USERNAME=caseflow_user
DB_PASSWORD=YOUR_LOCAL_DATABASE_PASSWORD
DB_NAME=caseflow_orm_lab
```

Verify that Git ignores this file.

```bash
git check-ignore .env
```

Create `.env.example` with placeholders, never the actual password.

### **Why not hardcode database credentials?**

Because:

- Credentials could enter Git history.
- Development and production environments need different configurations.
- Credential rotation becomes difficult.
- Configuration becomes coupled to application code.

Later, we will integrate secure secret management and separate database roles.

For now, these are local development credentials only.

## **Challenge 5.9.4 — Create our first TypeORM entity**

Create:

```plaintext
src/users/user.entity.ts
```

```typescript
import { Entity, Column, PrimaryColumn } from 'typeorm';

@Entity('users')
export class User {
  @PrimaryColumn({
    type: 'uuid',
    default: () => 'gen_random_uuid()',
  })
  id!: string;

  @Column({
    type: 'varchar',
    length: 255,
  })
  email!: string;

  @Column({
    name: 'first_name',
    type: 'varchar',
    length: 100,
  })
  firstName!: string;

  @Column({
    name: 'last_name',
    type: 'varchar',
    length: 100,
    nullable: true,
  })
  lastName!: string | null;

  @Column({
    type: 'varchar',
    length: 20,
  })
  status!: 'active' | 'blocked';

  @Column({
    name: 'created_at',
    type: 'timestamptz',
    default: () => 'now()',
  })
  createdAt!: Date;

  @Column({
    name: 'updated_at',
    type: 'timestamptz',
    default: () => 'now()',
  })
  updatedAt!: Date;

  @Column({
    name: 'deleted_at',
    type: 'timestamptz',
    nullable: true,
  })
  deletedAt!: Date | null;
}
```

Before using this entity, compare its column lengths, types, nullability and defaults with the schema you actually created:

```sql
\d+ users
```

### **What are decorators doing internally?**

Consider:

```typescript
@Column({
  name: 'first_name',
  type: 'varchar',
  length: 100,
})
firstName!: string;
```

This registers mapping metadata that TypeORM uses when constructing queries and hydrating entities.

TypeScript property

**firstName**

`string`

PostgreSQL column

**first_name**

`VARCHAR(100)`

TypeORM converts between these representations.

### **Why did we use&#x20;**`@PrimaryColumn`**&#x20;instead of&#x20;**`@PrimaryGeneratedColumn`**?**

We already made an architectural decision in our previous milestone to let PostgreSQL generate UUID values using `gen_random_uuid()`.

Rather than silently introducing a different generation strategy, we explicitly map that decision.

### **Why did we not use&#x20;**`@DeleteDateColumn`**?**

TypeORM's `@DeleteDateColumn` provides built-in soft-delete behavior and default filtering.

For our first experiment, we want soft-deletion filtering to remain explicit so that you understand exactly what query is executed.

Later, we can adopt the built-in mechanism deliberately.

Also, initializing `updated_at` with a default does not automatically update it on every modification. That requires separate application or database behavior.

## **Challenge 5.9.5 — Configure DataSource**

Create:

```plaintext
src/database/database.options.ts
```

```typescript
import 'dotenv/config';
import { DataSourceOptions } from 'typeorm';
import { join } from 'node:path';
import { User } from '../users/user.entity';

function requiredEnv(key: string): string {
  const value = process.env[key];

  if (!value) {
    throw new Error(`Missing environment variable: ${key}`);
  }

  return value;
}

export const databaseOptions: DataSourceOptions = {
  type: 'postgres',

  host: requiredEnv('DB_HOST'),
  port: Number(requiredEnv('DB_PORT')),
  username: requiredEnv('DB_USERNAME'),
  password: requiredEnv('DB_PASSWORD'),
  database: requiredEnv('DB_NAME'),

  entities: [User],

  migrations: [join(__dirname, 'migrations', '*.{ts,js}')],

  migrationsTableName: 'typeorm_migrations',

  synchronize: false,
  migrationsRun: false,

  logging: false,
};
```

Create:

```plaintext
src/database/data-source.ts
```

```typescript
import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { databaseOptions } from './database.options';

export default new DataSource(databaseOptions);
```

### **Why do we need a DataSource?**

A DataSource represents the configured database access environment.

It brings together:

- Database connection configuration.
- Connection pool management.
- Entity metadata.
- Repositories.
- Migration configuration.
- EntityManager.

```typescript
await dataSource.initialize();
```

Initialization prepares the database connection infrastructure and ORM metadata.

```typescript
await dataSource.destroy();
```

This releases the resources associated with that DataSource.

### **Why did we set these properties to false?**

```typescript
synchronize: false,
migrationsRun: false,
```

These are two different things.

| Setting         | Responsibility                                                            |
| --------------- | ------------------------------------------------------------------------- |
| `synchronize`   | Automatically modify the schema based on entity definitions               |
| `migrationsRun` | Automatically execute pending migrations during DataSource initialization |

We want migrations to execute as an explicit deployment step, not as a side effect of starting every application instance.

## **Challenge 5.9.6 — Connect TypeORM with NestJS**

Update your existing `app.module.ts` without removing the modules you already configured.

```typescript
import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { databaseOptions } from './database/database.options';

@Module({
  imports: [
    TypeOrmModule.forRoot(databaseOptions),

    // Preserve existing modules.
  ],
})
export class AppModule {}
```

NestJS provides `TypeOrmModule.forRoot()` for database configuration and `forFeature()` for registering repositories within feature modules.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://docs.nestjs.com&sz=32)

NestJS - A progressive Node.js framework

Now both the NestJS application and the TypeORM CLI can use the same database configuration.

**But the TypeORM CLI does not need to start the entire NestJS application to execute a migration.**

This is why we introduced a standalone DataSource.

# **Part 4 — Automated migrations**

## **Challenge 5.9.7 — Configure migration commands**

Add these scripts to your API's `package.json` without replacing your other scripts.

```json
{
  "scripts": {
    "typeorm": "typeorm-ts-node-commonjs",
    "migration:show": "typeorm-ts-node-commonjs migration:show -d src/database/data-source.ts",
    "migration:run": "typeorm-ts-node-commonjs migration:run -d src/database/data-source.ts --transaction each",
    "migration:revert": "typeorm-ts-node-commonjs migration:revert -d src/database/data-source.ts --transaction each"
  }
}
```

This configuration assumes your NestJS project uses CommonJS and already has `ts-node` installed. If it uses native ESM, use the ESM version of the TypeORM CLI instead.

Create the migrations directory:

```bash
mkdir -p src/database/migrations
```

Generate an empty migration:

```bash
pnpm typeorm migration:create \
  src/database/migrations/BaselineSchema
```

You should get a file similar to:

```plaintext
1798675200000-BaselineSchema.ts
```

The timestamp is generated when you run the command.

### **Implement the baseline**

List your previous SQL migrations:

```bash
ls -1 database/migrations
```

Review the schema-creation scripts from our previous milestones in their original dependency order.

Based on our earlier design, these include:

- Identity and roles.
- Permissions and role-permission mapping.
- Investigations and assignments.
- Investigation history.
- Persons and investigation-person mappings.
- Person relationships.
- Evidence.
- Evidence custody events.
- Relationship-evidence mappings.

Copy their reviewed DDL statements into the baseline migration using `queryRunner.query()`.

The pattern is:

```typescript
import { MigrationInterface, QueryRunner } from 'typeorm';

export class BaselineSchema1798675200000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    // Execute existing users and roles DDL.
    // Execute permission-related DDL.
    // Execute investigation-related DDL.
    // Execute person and evidence-related DDL.

    // Each reviewed SQL block is executed using:
    // await queryRunner.query(`...`);
  }

  async down(): Promise<void> {
    throw new Error('Baseline rollback requires an explicit recovery plan');
  }
}
```

Keep the class name and timestamp generated by your CLI.

**Important:** This is a migration template, not the complete existing schema. Do not run it until you have incorporated the actual DDL.

While transferring the SQL:

1. Remove the original outer `BEGIN` and `COMMIT` statements because TypeORM will manage the transaction.
2. Preserve foreign keys, partial indexes, unique constraints and check constraints.
3. Do not include previous testing SQL or synthetic user records.
4. Put required roles, permissions and role-permission reference data into a separate reviewed reference-data migration.
5. Do not modify already-executed migration files.

### **Why separate reference data and testing data?**

| Reference data                        | Testing data              |
| ------------------------------------- | ------------------------- |
| Roles                                 | Example investigators     |
| Permissions                           | Dummy investigations      |
| Role-permission mappings              | Synthetic evidence        |
| Required by application functionality | Required only for testing |

Production deployments should not accidentally create our testing users and investigations.

## **Challenge 5.9.8 — Run the migrations**

After implementing the baseline:

```bash
pnpm migration:show
```

Expected output:

```plaintext
[ ] BaselineSchema...
```

Execute:

```bash
pnpm migration:run
```

Check again:

```bash
pnpm migration:show
```

Expected:

```plaintext
[X] BaselineSchema...
```

Connect to the laboratory database:

```bash
docker exec -it caseflow-postgres \
  psql -U caseflow_user -d caseflow_orm_lab
```

Inspect tables:

```sql
\dt
```

Inspect migration history:

```sql
SELECT *
FROM typeorm_migrations;
```

Now run the migration command again:

```bash
pnpm migration:run
```

**Expected behavior:** TypeORM reports no pending migrations.

This demonstrates the value of migration history.

However, this does not mean migration SQL itself is inherently idempotent. The migration runner is responsible for tracking successful execution.

## **Challenge 5.9.9 — Your first incremental TypeORM migration**

Suppose our CaseFlow administrative dashboard needs to retrieve active users ordered by their creation date.

```sql
SELECT id, email, created_at
FROM users
WHERE deleted_at IS NULL
  AND status = 'active'
ORDER BY created_at DESC, id DESC
LIMIT 20;
```

We can introduce a partial index to support this access pattern.

```bash
pnpm typeorm migration:create \
  src/database/migrations/AddActiveUsersIndex
```

Inside the generated migration class:

```typescript
async up(queryRunner: QueryRunner): Promise<void> {
  await queryRunner.query(`
    CREATE INDEX idx_users_active_created_at
    ON users (created_at, id)
    WHERE deleted_at IS NULL
      AND status = 'active'
  `);
}

async down(queryRunner: QueryRunner): Promise<void> {
  await queryRunner.query(`
    DROP INDEX idx_users_active_created_at
  `);
}
```

This index is an engineering hypothesis for a particular query pattern. We will validate its effectiveness with realistic data and execution plans in Milestone 5.11.

### **Experiment**

Execute the following commands sequentially:

```bash
pnpm migration:show

pnpm migration:run

pnpm migration:show

pnpm migration:revert

pnpm migration:show

pnpm migration:run
```

Verify the index from PostgreSQL:

```sql
SELECT indexname, indexdef
FROM pg_indexes
WHERE tablename = 'users';
```

You have now practised:

- Creating a migration.
- Executing it.
- Tracking it.
- Reverting it.
- Reapplying it.

Use the laboratory database for this experiment, not production.

# **Part 5 — Repository pattern and entity operations**

## **7. Understanding Repository and EntityManager**

A repository is focused on a particular entity.

```typescript
const userRepository = dataSource.getRepository(User);
```

An EntityManager can operate across multiple entities.

```typescript
const manager = dataSource.manager;

await manager.find(User);
```

| Component     | Scope                                               |
| ------------- | --------------------------------------------------- |
| DataSource    | Entire configured database environment              |
| EntityManager | Operations across entities                          |
| Repository    | Operations associated with one entity               |
| QueryRunner   | Operations through a particular database connection |

## **Challenge 5.9.10 — Execute your first ORM query**

Create:

```plaintext
src/database/experiment.ts
```

```typescript
import dataSource from './data-source';
import { User } from '../users/user.entity';
import { IsNull } from 'typeorm';

async function main() {
  try {
    await dataSource.initialize();

    console.log('PostgreSQL connection established');

    const repository = dataSource.getRepository(User);

    const users = await repository.find({
      select: {
        id: true,
        email: true,
        status: true,
      },
      where: {
        status: 'active',
        deletedAt: IsNull(),
      },
      take: 10,
    });

    console.log(users);
  } finally {
    if (dataSource.isInitialized) {
      await dataSource.destroy();
    }
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
```

Run from `apps/api`:

```bash
pnpm exec ts-node src/database/experiment.ts
```

If the laboratory database has no users, an empty array is a valid result.

Insert a synthetic test user if necessary, ensuring that the insert matches your actual schema.

### **Experiment: Observe the generated SQL**

Temporarily change:

```typescript
logging: false,
```

To:

```typescript
logging: ['query', 'error'],
```

Execute the experiment again.

Observe how TypeORM translates:

```typescript
deletedAt: IsNull();
```

Into a PostgreSQL condition:

```sql
deleted_at IS NULL
```

Restore logging afterward. Query logging can expose sensitive information through SQL parameters, particularly in an investigation platform.

## **8. An important TypeORM distinction:&#x20;**`create`**,&#x20;**`save`**,&#x20;**`insert`**,&#x20;**`update`

Consider:

```typescript
const user = repository.create({
  email: 'investigator@example.test',
});
```

Does this create a row in PostgreSQL?

**No.**

It creates an entity object in application memory.

| Method     | Behavior                                                 |
| ---------- | -------------------------------------------------------- |
| `create()` | Constructs an entity instance without database I/O       |
| `save()`   | Persists an entity, inserting or updating as appropriate |
| `insert()` | Executes an insertion operation                          |
| `update()` | Executes an update directly against matching rows        |
| `find()`   | Retrieves matching entities                              |
| `remove()` | Removes a supplied entity                                |
| `delete()` | Deletes rows matching specified criteria                 |

### **Why not always use&#x20;**`save()`**?**

`save()` provides convenient persistence semantics but can perform additional database operations depending on the entity, its state, relationships and configuration.

When you know that you are explicitly creating a new record, `insert()` can make that intention clearer.

When implementing a precise state transition, a conditional `UPDATE` may be more appropriate than loading an entire object and calling `save()`.

A senior engineer chooses operations according to business invariants, concurrency requirements and performance.

# **Part 6 — Relationships and the N+1 problem**

## **9. Why will we not use a simple&#x20;**`@ManyToMany`**&#x20;for user roles?**

Remember our previous RBAC modelling.

**users**

id — PK

email

status

1N

**user_roles**

id — PK

user_id — FK

role_id — FK

granted_by

granted_at

revoked_at

N1

**roles**

id — PK

code

name

Our mapping table is more than a pair of foreign keys.

It has its own:

- Identity.
- Assignment lifecycle.
- Grant information.
- Revocation history.
- Business constraints.

Therefore, we should represent `user_roles` as an explicit entity containing two many-to-one relationships.

This preserves the historical modelling decisions from Milestone 5.5.

An automatically managed, simple many-to-many junction table would not adequately represent this domain.

## **10. The N+1 query problem**

Suppose an application fetches 100 users and then independently fetches the roles of each user.

```typescript
const users = await userRepository.find();

for (const user of users) {
  const roles = await userRoleRepository.findBy({
    userId: user.id,
  });
}
```

How many database queries are executed?

One query to fetch users, plus 100 queries to fetch their roles.

### **N+1 problem simulator**

Number of users

# **100**

1

500

1000

Query count

N+1 queries

101

Batch loading

**2**

Single JOIN

**1**

A simplified query-count comparison. Actual latency also depends on result size, indexes, database load and network costs.

We could solve this using a joined query:

```sql
SELECT
    u.id,
    u.email,
    r.code
FROM users u
LEFT JOIN user_roles ur
    ON ur.user_id = u.id
    AND ur.revoked_at IS NULL
LEFT JOIN roles r
    ON r.id = ur.role_id;
```

Or retrieve the users in one query and all their role assignments in a second batched query.

### **Is a single JOIN always the best solution?**

No.

When joining multiple one-to-many relationships, the result can grow dramatically.

If an investigation has:

- 10 investigators.
- 20 evidence records.
- 15 linked persons.

An indiscriminate join across all three collections could produce 3,000 intermediate result rows for a single investigation.

This is related to the Cartesian multiplication problems you have encountered in your production backend work.

**The goal is not to minimize the number of SQL statements at any cost. The goal is efficient, correct data retrieval.**

# **Part 7 — Migration failure scenarios in production**

## **Scenario 1 — Five Kubernetes pods execute migrations simultaneously**

Suppose we configure:

```typescript
migrationsRun: true;
```

Our deployment creates five application pods.

Pod 1

Pod 2

Pod 3

Pod 4

Pod 5

**PostgreSQL**

Potential concurrent migration execution and DDL lock contention

Several processes may observe the same pending migration.

Possible consequences:

- Duplicate table or index errors.
- Startup failures.
- Lock contention.
- Failed application deployments.

### **Recommended production architecture**

**CI/CD Pipeline**

**Dedicated migration job**

Executes migrations once per coordinated deployment

**Migration successful**

API Pod 1

API Pod 2

API Pod 3

We will implement this later during Kubernetes and CI/CD milestones.

In production, we should also distinguish between:

- A migration database role with schema modification privileges.
- An application database role with only required runtime privileges.

## **Scenario 2 — A migration fails halfway**

```sql
CREATE TABLE investigation_tags (...);

ALTER TABLE investigations
ADD COLUMN invalid_column unknown_type;
```

The first operation succeeds, but the second fails.

What happens?

With our `--transaction each` configuration, TypeORM executes each migration within its own transaction. If the migration contains transactional PostgreSQL DDL, failure causes that migration's changes to roll back.

Earlier successfully committed migrations remain applied.

TypeORM also supports wrapping all pending migrations in one transaction or disabling the wrapper when necessary.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://typeorm.io&sz=32)

TypeORM

### **Important exception**

Some PostgreSQL commands, such as `CREATE INDEX CONCURRENTLY`, cannot execute inside a transaction block.

Production migration design must account for such exceptions rather than assuming that every schema change is automatically transactional.

## **Scenario 3 — Zero-downtime schema changes**

Suppose we want to rename:

```plaintext
users.email → users.email_address
```

If we rename the column while older application instances are still running, those instances may immediately fail.

### **Better approach: Expand and contract**

1. **Expand**

   Add `email_address` without removing `email`.

2. **Deploy compatible application**

   Temporarily maintain compatibility with both columns.

3. **Backfill**

   Populate the new column in controlled batches and verify consistency.

4. **Switch**

   Move application reads to `email_address`.

5. **Contract**

   Remove the old column only when no application version depends on it.

This is how we should approach incompatible schema changes during rolling deployments.

## **Scenario 4 — Using automatic migration generation against an existing database**

TypeORM supports generating migrations by comparing entity metadata against the existing schema.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://typeorm.io&sz=32)

TypeORM

```bash
pnpm typeorm migration:generate \
  src/database/migrations/SchemaChange \
  -d src/database/data-source.ts
```

Should we run this immediately?

**No.**

Currently, we have mapped only the `User` entity, while our database contains many tables and advanced PostgreSQL constraints.

Automatically generated migrations could propose unwanted schema changes. We must first map the relevant entities correctly and review the handling of database-specific features.

Even after full integration, generated migrations require human review.

Our rule:

> Database design decisions come from engineering requirements. The ORM is responsible for implementing those decisions, not making them independently.

# **Part 8 — Your senior-level engineering challenge**

Prince, imagine we have already started implementing the Investigation Service.

Two investigators simultaneously attempt to update the same investigation.

Both requests execute:

```typescript
const investigation = await repository.findOneByOrFail({
  id: investigationId,
});

investigation.status = newStatus;

await repository.save(investigation);
```

Initial state:

```plaintext
status  = IN_PROGRESS
version = 5
```

**Request A**

Investigator

Reads version 5

Sets UNDER_REVIEW

Saves change

**Request B**

Another investigator

Reads version 5

Applies stale decision

Attempts save

**Question: Does TypeORM automatically protect our business invariant?**

Think about:

- Lost updates.
- Pessimistic locking.
- Optimistic concurrency control.
- Conditional updates.
- State-machine validation.
- Atomic investigation history recording.

We will solve this practically in Milestone 5.10.

# **Part 9 — Senior-level interview questions**

Try answering these independently before moving forward.

1. What happens internally when `repository.findOneBy()` is executed?
2. What is the difference between an ORM and a database driver?
3. Why did we choose Data Mapper instead of Active Record?
4. What is the difference between `repository.create()` and `repository.save()`?
5. What is the difference between DataSource, EntityManager, Repository and QueryRunner?
6. Why is `synchronize: true` dangerous in production?
7. How would you introduce TypeORM migrations into an existing production database with millions of records?
8. What happens if multiple Kubernetes pods attempt to execute the same migration?
9. What is the N+1 query problem? How would you identify and resolve it?
10. Why is eager loading not always desirable?
11. Can every database migration be safely reverted?
12. Why might a generated migration be dangerous even if TypeORM generates valid SQL?
13. How would you rename a critical database column without downtime?
14. What happens if two concurrent requests load and save the same entity?
15. When would you prefer raw SQL over an ORM?

# **Part 10 — Milestone completion criteria**

### **Milestone 5.9 checklist**

0/12

Install TypeORM dependencies

Create the separate PostgreSQL laboratory database

Configure database environment variables

Create and verify the User entity mapping

Configure the standalone DataSource

Integrate TypeORM with NestJS

Implement the baseline schema migration

Separate reference data from test data

Execute migrations and verify migration history

Create, revert and reapply the incremental index migration

Execute the first Repository query and inspect generated SQL

Answer the senior-level interview questions

### **Suggested Git commit**

After verifying the implementation:

```bash
git add .

git commit -m "feat(api): integrate TypeORM and versioned database migrations"

git push origin main
```

I have provided the implementation plan and experiments but have not modified your GitHub repository or verified your current SQL files. The baseline must be constructed from your actual existing migrations before this milestone can be marked complete.

# **Upcoming PostgreSQL milestones**

| Milestone | Topics                                                                            |
| --------- | --------------------------------------------------------------------------------- |
| **5.9**   | TypeORM integration and automated migrations                                      |
| **5.10**  | Connection pooling, transactions, isolation levels, MVCC, locking and concurrency |
| **5.11**  | B-tree indexes, composite indexes, query optimization, EXPLAIN ANALYZE            |
| **5.12**  | PostgreSQL integration testing, Testcontainers and concurrent-request testing     |

After Milestone 5, we will have the database foundation necessary to build the actual CaseFlow backend.

**Next milestone — 5.10: Connection Pooling, Transaction Management and Concurrency Control**

This will be one of our most important milestones for becoming a strong senior backend engineer. We will intentionally create race conditions, lost updates, deadlocks and connection-pool exhaustion, understand why they happen internally, and implement the appropriate solutions.
