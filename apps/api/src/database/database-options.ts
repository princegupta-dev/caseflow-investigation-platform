import 'reflect-metadata';
import { config } from 'dotenv';
import { extname, join } from 'node:path';
import type { PostgresConnectionOptions } from 'typeorm/driver/postgres/PostgresConnectionOptions.js';
import { entities } from './entities/index.js';

// Resolve relative to both src/database and dist/database, independent of cwd.
// Injected environment variables take precedence. Never read the Compose .env.
config({ path: join(import.meta.dirname, '../../.env'), quiet: true });

export function portNumber(key: string, value: string): number {
  if (!/^\d+$/.test(value) || Number(value) < 1 || Number(value) > 65535) {
    throw new Error(`${key} must be a port between 1 and 65535`);
  }
  return Number(value);
}

export const historyTable = 'caseflow_migrations';

export function databaseOptions(
  env: NodeJS.ProcessEnv = process.env,
): PostgresConnectionOptions {
  function required(key: string): string {
    const value = env[key];
    if (!value?.trim()) throw new Error(`Missing ${key}`);
    return value;
  }

  const ssl = env.DB_SSL ?? String(env.NODE_ENV === 'production');
  if (ssl !== 'true' && ssl !== 'false') {
    throw new Error('DB_SSL must be true or false');
  }

  return {
    type: 'postgres',
    host: required('DB_HOST'),
    port: portNumber('DB_PORT', required('DB_PORT')),
    username: required('DB_USERNAME'),
    password: required('DB_PASSWORD'),
    database: required('DB_NAME'),
    ssl: ssl === 'true' ? { rejectUnauthorized: true } : false,
    schema: 'public',
    extra: { options: '-c search_path=public' },
    poolSize: 10,
    connectTimeoutMS: 5000,
    applicationName: 'caseflow',
    installExtensions: false,
    uuidExtension: 'pgcrypto',
    parseInt8: false,
    invalidWhereValuesBehavior: { null: 'throw', undefined: 'throw' },
    entities,
    migrations: [
      join(
        import.meta.dirname,
        'migrations',
        `[0-9]*-*${extname(import.meta.filename)}`,
      ),
    ],
    migrationsTableName: historyTable,
    migrationsTransactionMode: 'all',
    synchronize: false,
    migrationsRun: false,
    dropSchema: false,
    logging: false,
  };
}
