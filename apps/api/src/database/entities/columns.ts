// The Postgres driver reads gen_random_uuid() as a generated UUID. Recording
// both prevents a spurious change to every key when generating a migration.
export function uuidPrimaryKey(primaryKeyConstraintName: string) {
  return {
    type: 'uuid',
    generated: 'uuid',
    default: () => 'gen_random_uuid()',
    primaryKeyConstraintName,
  } as const;
}
