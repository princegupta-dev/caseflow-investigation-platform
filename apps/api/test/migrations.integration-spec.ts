import type { MigrationInterface, QueryRunner } from 'typeorm';
import { MigrationExecutor } from 'typeorm';
import { manageMigrations } from '../src/database/migration-runner.js';
import { RequiredRbac1798675200001 } from '../src/database/migrations/1798675200001-RequiredRbac.js';
import { createTestDataSource } from './test-data-source.js';

// These migrations only exist in the test process, outside the CLI glob.
class ScratchTable1999999999998 implements MigrationInterface {
  async up(runner: QueryRunner) {
    await runner.query('CREATE TABLE scratch (value integer NOT NULL)');
  }
  async down(runner: QueryRunner) {
    await runner.query('DROP TABLE scratch');
  }
}

class IntentionalFailure1999999999999 implements MigrationInterface {
  async up(runner: QueryRunner) {
    await runner.query('INSERT INTO scratch VALUES (42)');
    await runner.query('INSERT INTO scratch VALUES (NULL)');
  }
  async down() {
    throw new Error('Must never be recorded');
  }
}

describe('PostgreSQL migration lifecycle', () => {
  const db = createTestDataSource('caseflow_migrations_test');
  const history = async () =>
    (await new MigrationExecutor(db).getExecutedMigrations())
      .reverse()
      .map((m) => m.name);
  const names = ['BaselineSchema1798675200000', 'RequiredRbac1798675200001'];
  const tables = () =>
    db.query("SELECT tablename FROM pg_tables WHERE schemaname = 'public'");

  beforeAll(async () => {
    await db.initialize();
  });

  afterAll(async () => {
    if (db.isInitialized) await db.destroy();
  });

  it('connects without writing, refuses an unmanaged schema and migrates an empty database once', async () => {
    expect(await db.query('SELECT current_database() AS db')).toEqual([
      { db: 'caseflow_migrations_test' },
    ]);
    expect(await manageMigrations(db, 'show')).toEqual(
      names.map((m) => `[ ] ${m}`),
    );
    expect(await tables()).toEqual([]);
    await db.query('CREATE TABLE preexisting (id integer)');
    await expect(manageMigrations(db, 'run')).rejects.toThrow(
      'Untracked schema',
    );
    expect(await tables()).toEqual([{ tablename: 'preexisting' }]);
    await db.query('DROP TABLE preexisting');

    expect(await manageMigrations(db, 'run')).toEqual(
      names.map((m) => `Applied ${m}`),
    );
    expect(await history()).toEqual(names);
    expect(await manageMigrations(db, 'show')).toEqual(
      names.map((m) => `[X] ${m}`),
    );
    expect(await manageMigrations(db, 'run')).toEqual([
      'No pending migrations',
    ]);
    expect(await history()).toEqual(names);
    expect(await db.query('SELECT * FROM users')).toEqual([]);
    expect(await db.query('SELECT * FROM investigations')).toEqual([]);
  });

  describe('after migration', () => {
    // Keep focused runs independent of the empty-database scenario above.
    beforeAll(async () => {
      await manageMigrations(db, 'run');
    });

    it('matches the migrated catalog without generating schema changes', async () => {
      expect(db.entityMetadatas).toHaveLength(15);
      expect(db.entityMetadatas.flatMap((m) => m.columns)).toHaveLength(107);
      const diff = await db.driver.createSchemaBuilder().log();
      expect(diff.upQueries.map((q) => q.query)).toEqual([]);
    });

    it('rejects a release with an unrecorded migration older than the latest applied migration', async () => {
      const older = new ScratchTable1999999999998();
      db.migrations.push(
        Object.assign(older, { name: 'OutOfOrder1700000000000' }),
      );
      try {
        await expect(manageMigrations(db, 'run')).rejects.toThrow(
          'Migration history differs',
        );
        expect(await history()).toEqual(names);
      } finally {
        db.migrations.pop();
      }
    });

    it('refuses to reseed or undo required RBAC on a populated database', async () => {
      await expect(
        db.transaction(async ({ queryRunner }) => {
          if (!queryRunner) throw new Error('Missing transaction');
          await new RequiredRbac1798675200001().up(queryRunner);
        }),
      ).rejects.toThrow('Existing RBAC data');
      await expect(manageMigrations(db, 'revert')).rejects.toThrow('Refusing');
      expect(await history()).toEqual(names);
      expect(
        await db.query('SELECT count(*)::int AS n FROM role_permissions'),
      ).toEqual([{ n: 11 }]);
    });

    it('rejects overlapping writers and releases the lock at transaction end', async () => {
      await db.transaction(async (manager) => {
        await manager.query(
          "SELECT pg_advisory_xact_lock(hashtext('caseflow:migrations'))",
        );
        await expect(manageMigrations(db, 'run')).rejects.toThrow(
          'Another migration runner',
        );
      });
      expect(await manageMigrations(db, 'run')).toEqual([
        'No pending migrations',
      ]);
    });

    it('rolls back DDL, inserted rows and migration history together on failure', async () => {
      db.migrations.push(
        new ScratchTable1999999999998(),
        new IntentionalFailure1999999999999(),
      );
      try {
        await expect(manageMigrations(db, 'run')).rejects.toMatchObject({
          driverError: { code: '23502' },
        });
        expect(await tables()).not.toContainEqual({ tablename: 'scratch' });
        expect(await history()).toEqual(names);
      } finally {
        db.migrations.splice(-2);
      }
    });

    it('runs, reverts and reapplies a reversible test migration', async () => {
      db.migrations.push(new ScratchTable1999999999998());
      try {
        for (let run = 0; run < 2; run++) {
          await manageMigrations(db, 'run');
          expect(await tables()).toContainEqual({ tablename: 'scratch' });
          expect(await history()).toEqual([
            ...names,
            'ScratchTable1999999999998',
          ]);
          await manageMigrations(db, 'revert');
          expect(await tables()).not.toContainEqual({ tablename: 'scratch' });
          expect(await history()).toEqual(names);
        }
      } finally {
        db.migrations.pop();
      }
    });
  });
});
