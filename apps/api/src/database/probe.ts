import { NestFactory } from '@nestjs/core';
import { DatabaseModule } from './database.module.js';
import { RoleQueries } from './role.queries.js';

const app = await NestFactory.createApplicationContext(DatabaseModule, {
  logger: false,
  abortOnError: false,
});
try {
  const queries = app.get(RoleQueries);
  const role = await queries.findByCode('INVESTIGATOR');
  if (!role) throw new Error('Missing INVESTIGATOR reference role');
  const codes = await queries.activePermissionCodes(role.code);
  console.log(
    `Connected. INVESTIGATOR has ${codes.length} active permissions.`,
  );
} finally {
  await app.close();
}
