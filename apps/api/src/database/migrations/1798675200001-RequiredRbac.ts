import type { MigrationInterface, QueryRunner } from 'typeorm';

// Frozen snapshot. Apply future changes in a new migration.
export class RequiredRbac1798675200001 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) {
      throw new Error(
        'RequiredRbac1798675200001 requires a TypeORM transaction',
      );
    }

    // Hold the emptiness check through commit. Replaying grants into a
    // populated system could restore permissions that were revoked.
    await queryRunner.query(`
      LOCK TABLE roles, permissions, role_permissions IN SHARE ROW EXCLUSIVE MODE NOWAIT;

      DO $$
      BEGIN
          IF EXISTS (SELECT FROM roles)
              OR EXISTS (SELECT FROM permissions)
              OR EXISTS (SELECT FROM role_permissions)
          THEN
              RAISE EXCEPTION 'Existing RBAC data requires separate review and approval before adoption';
          END IF;
      END;
      $$;
    `);

    // 003_create_default_roles.sql
    await queryRunner.query(`
      INSERT INTO roles (code, name, description)
      VALUES
      (
          'ADMINISTRATOR',
          'Administrator',
          'Manages users, roles and system configuration'
      ),
      (
          'INVESTIGATOR',
          'Investigator',
          'Investigates assigned cases and manages evidence'
      ),
      (
          'SUPERVISOR',
          'Supervisor',
          'Reviews investigations and supervises investigators'
      );
    `);

    // 014_create_default_permissions.sql
    await queryRunner.query(`
      INSERT INTO permissions (code, name, description)
      VALUES
      (
          'investigations:create',
          'Create Investigation',
          'Allows creation of investigations'
      ),
      (
          'investigations:read',
          'Read Investigation',
          'Allows investigation access subject to resource policy'
      ),
      (
          'investigations:review',
          'Review Investigation',
          'Allows reviewing investigations'
      ),
      (
          'investigations:close',
          'Close Investigation',
          'Allows closing investigations'
      ),
      (
          'investigations:reopen',
          'Reopen Investigation',
          'Allows reopening closed investigations'
      ),
      (
          'evidence:upload',
          'Upload Evidence',
          'Allows uploading investigation evidence'
      ),
      (
          'evidence:read',
          'Read Evidence',
          'Allows evidence access subject to resource policy'
      ),
      (
          'users:manage',
          'Manage Users',
          'Allows managing user accounts'
      ),
      (
          'roles:assign',
          'Assign Roles',
          'Allows authorized role assignment'
      );
    `);

    // 015_assign_role_permissions.sql used ADMIN instead of the code in 003.
    await queryRunner.query(`
      INSERT INTO role_permissions (
          role_id,
          permission_id
      )
      SELECT
          r.id,
          p.id
      FROM (
          VALUES
              ('INVESTIGATOR', 'investigations:create'),
              ('INVESTIGATOR', 'investigations:read'),
              ('INVESTIGATOR', 'evidence:upload'),
              ('INVESTIGATOR', 'evidence:read'),

              ('SUPERVISOR', 'investigations:read'),
              ('SUPERVISOR', 'investigations:review'),
              ('SUPERVISOR', 'investigations:close'),
              ('SUPERVISOR', 'investigations:reopen'),
              ('SUPERVISOR', 'evidence:read'),

              ('ADMINISTRATOR', 'users:manage'),
              ('ADMINISTRATOR', 'roles:assign')
      ) AS mapping(role_code, permission_code)

      JOIN roles r
          ON r.code = mapping.role_code

      JOIN permissions p
          ON p.code = mapping.permission_code;

      DO $$
      BEGIN
          IF (
              SELECT COUNT(*)
              FROM role_permissions
              WHERE revoked_at IS NULL
          ) <> 11 THEN
              RAISE EXCEPTION 'Expected 11 active permission mappings';
          END IF;
      END;
      $$;
    `);
  }

  async down(): Promise<void> {
    throw new Error(
      'Refusing to remove RBAC history. Use a reviewed forward migration.',
    );
  }
}
