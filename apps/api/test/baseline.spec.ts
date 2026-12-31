import { readFileSync, readdirSync } from 'node:fs';
import type { QueryRunner } from 'typeorm';
import { BaselineSchema1798675200000 } from '../src/database/migrations/1798675200000-BaselineSchema.js';

it('preserves the reviewed DDL scripts without outer transaction wrappers', async () => {
  const folder = new URL('../database/migrations/', import.meta.url);
  const scripts = readdirSync(folder)
    .filter((file) => /^(001|013|017|018|019|021|022|023|024|025)_/.test(file))
    .sort();
  expect(scripts).toHaveLength(10);
  const expected = scripts.map((file) =>
    readFileSync(new URL(file, folder), 'utf8')
      .trim()
      .replace(/^BEGIN;\s*/, '')
      .replace(/\s*COMMIT;$/, '')
      .trim(),
  );
  const ddl: string[] = [];
  const capture = {
    isTransactionActive: true,
    query: async (sql: string) => ddl.push(sql.replace(/^ {6}/gm, '').trim()),
  };
  const baseline = new BaselineSchema1798675200000();
  await baseline.up(capture as unknown as QueryRunner);
  expect(ddl).toEqual(expected);
  await expect(baseline.down()).rejects.toThrow('Refusing');
});
