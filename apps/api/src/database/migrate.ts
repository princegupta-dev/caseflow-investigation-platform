import dataSource from './data-source.js';
import { manageMigrations } from './migration-runner.js';

if (process.argv.length !== 3) {
  throw new Error('Expected exactly one action. Migration flags are disabled.');
}

try {
  await dataSource.initialize();
  const lines = await manageMigrations(dataSource, process.argv[2]);
  console.log(lines.join('\n'));
} catch (error) {
  console.error(error instanceof Error ? error.message : 'Migration failed');
  process.exitCode = 1;
} finally {
  if (dataSource.isInitialized) await dataSource.destroy();
}
