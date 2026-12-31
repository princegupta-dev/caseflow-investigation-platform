import { DataSource } from 'typeorm';
import { databaseOptions } from '../src/database/database-options.js';

// The lab launcher generates a unique login and password in a new cluster.
// Never fall back to credentials for a developer's normal database.
export function testDatabaseOptions() {
  const options = databaseOptions();
  if (
    process.env.NODE_ENV !== 'test' ||
    options.host !== '127.0.0.1' ||
    options.database !== 'caseflow_orm_test' ||
    !/^lab_[a-f0-9]{16}$/.test(options.username ?? '') ||
    !/^[a-f0-9]{48}$/.test(String(options.password))
  ) {
    throw new Error('Run through database/postgres-lab.sh only');
  }
  return options;
}

export function createTestDataSource(
  database:
    'caseflow_orm_test' | 'caseflow_migrations_test' = 'caseflow_orm_test',
) {
  return new DataSource({ ...testDatabaseOptions(), database });
}
