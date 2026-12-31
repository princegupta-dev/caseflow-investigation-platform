import { DataSource, MigrationExecutor } from 'typeorm';
import { historyTable } from './database-options.js';

export async function manageMigrations(source: DataSource, action: string) {
  if (!['show', 'run', 'revert'].includes(action)) {
    throw new Error('Expected show, run or revert');
  }
  if (!source.migrations.length) throw new Error('No migrations packaged');

  // One transaction owns both the lock and the executor's connection. This
  // also rolls back the initial history table if the first run fails.
  return source.transaction(async ({ queryRunner }) => {
    if (!queryRunner) throw new Error('Expected a transactional query runner');
    const executor = new MigrationExecutor(source, queryRunner);
    executor.transaction = 'all';
    if (action === 'show') {
      // TypeORM showMigrations() creates the table on first use.
      await queryRunner.query(
        'SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY',
      );
    } else {
      const [lock] = await queryRunner.query(
        "SELECT pg_try_advisory_xact_lock(hashtext('caseflow:migrations')) AS acquired",
      );
      if (!lock.acquired) throw new Error('Another migration runner is active');
      await queryRunner.query("SET LOCAL lock_timeout = '5s'");
    }

    const executed = (await executor.getExecutedMigrations()).reverse();
    const pending = await executor.getPendingMigrations();
    if (action === 'show') {
      return [
        ...executed.map((m) => `[X] ${m.name}`),
        ...pending.map((m) => `[ ] ${m.name}`),
      ];
    }

    const known = new Set(
      source.migrations.map((m) => m.name ?? m.constructor.name),
    );
    const ordered = [...executed, ...pending];
    if (
      ordered.length !== known.size ||
      ordered.some(
        (m, i) =>
          !known.has(m.name) ||
          m.name.slice(-13) !== String(m.timestamp) ||
          (i > 0 && ordered[i - 1].timestamp >= m.timestamp),
      )
    ) {
      throw new Error(
        'Migration history differs from this release. Review before proceeding.',
      );
    }

    if (action === 'revert') {
      const last = executed.at(-1);
      if (!last) return ['Nothing to revert'];
      await executor.undoLastMigration();
      return [`Reverted ${last.name}`];
    }
    if (!executed.length) {
      const tables = await queryRunner.query(
        "SELECT 1 FROM pg_catalog.pg_tables WHERE schemaname = 'public' AND tablename <> $1 LIMIT 1",
        [historyTable],
      );
      if (tables.length) {
        throw new Error(
          'Untracked schema. Verify the baseline and obtain adoption approval first.',
        );
      }
    }
    const applied = await executor.executePendingMigrations();
    return applied.length
      ? applied.map((m) => `Applied ${m.name}`)
      : ['No pending migrations'];
  });
}
