import type { MigrationInterface, QueryRunner } from 'typeorm';

// Frozen snapshot. Apply future changes in a new migration.
export class BaselineSchema1798675200000 implements MigrationInterface {
  async up(queryRunner: QueryRunner): Promise<void> {
    if (!queryRunner.isTransactionActive) {
      throw new Error(
        'BaselineSchema1798675200000 requires a TypeORM transaction',
      );
    }

    // 001_create_identity_and_roles.sql
    await queryRunner.query(`
      CREATE TABLE users (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

          email VARCHAR(255) NOT NULL,
          first_name VARCHAR(100) NOT NULL,
          last_name VARCHAR(100),

          status VARCHAR(20) NOT NULL DEFAULT 'active',

          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          deleted_at TIMESTAMPTZ,

          CONSTRAINT chk_users_status
              CHECK (status IN ('active', 'blocked'))
      );

      CREATE UNIQUE INDEX uq_users_active_email
          ON users (LOWER(email))
          WHERE deleted_at IS NULL;


      CREATE TABLE roles (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

          code VARCHAR(50) NOT NULL UNIQUE,
          name VARCHAR(100) NOT NULL,
          description TEXT,

          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );


      CREATE TABLE user_roles (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

          user_id UUID NOT NULL,
          role_id UUID NOT NULL,

          granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          granted_by UUID,

          revoked_at TIMESTAMPTZ,
          revoked_by UUID,
          revocation_reason TEXT,

          CONSTRAINT fk_user_roles_user
              FOREIGN KEY (user_id)
              REFERENCES users(id)
              ON DELETE RESTRICT,

          CONSTRAINT fk_user_roles_role
              FOREIGN KEY (role_id)
              REFERENCES roles(id)
              ON DELETE RESTRICT,

          CONSTRAINT fk_user_roles_granted_by
              FOREIGN KEY (granted_by)
              REFERENCES users(id)
              ON DELETE RESTRICT,

          CONSTRAINT fk_user_roles_revoked_by
              FOREIGN KEY (revoked_by)
              REFERENCES users(id)
              ON DELETE RESTRICT,

          CONSTRAINT chk_user_roles_revocation
              CHECK (
                  (
                      revoked_at IS NULL
                      AND revoked_by IS NULL
                      AND revocation_reason IS NULL
                  )
                  OR
                  (
                      revoked_at IS NOT NULL
                      AND revoked_at >= granted_at
                      AND revoked_by IS NOT NULL
                      AND revocation_reason IS NOT NULL
                      AND LENGTH(TRIM(revocation_reason)) > 0
                  )
              )
      );

      CREATE UNIQUE INDEX uq_user_roles_active
          ON user_roles (user_id, role_id)
          WHERE revoked_at IS NULL;

      CREATE INDEX idx_user_roles_role_id
          ON user_roles (role_id);
    `);

    // 013_create_permissions_and_role_permissions.sql
    await queryRunner.query(`
      CREATE TABLE permissions (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

          code VARCHAR(100) NOT NULL UNIQUE,
          name VARCHAR(150) NOT NULL,
          description TEXT,

          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );

      CREATE TABLE role_permissions (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

          role_id UUID NOT NULL,
          permission_id UUID NOT NULL,

          granted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          granted_by UUID,

          revoked_at TIMESTAMPTZ,
          revoked_by UUID,
          revocation_reason TEXT,

          CONSTRAINT fk_role_permissions_role
              FOREIGN KEY (role_id)
              REFERENCES roles(id)
              ON DELETE RESTRICT,

          CONSTRAINT fk_role_permissions_permission
              FOREIGN KEY (permission_id)
              REFERENCES permissions(id)
              ON DELETE RESTRICT,

          CONSTRAINT fk_role_permissions_granted_by
              FOREIGN KEY (granted_by)
              REFERENCES users(id)
              ON DELETE RESTRICT,

          CONSTRAINT fk_role_permissions_revoked_by
              FOREIGN KEY (revoked_by)
              REFERENCES users(id)
              ON DELETE RESTRICT,

          CONSTRAINT chk_role_permissions_revocation
              CHECK (
                  (
                      revoked_at IS NULL
                      AND revoked_by IS NULL
                      AND revocation_reason IS NULL
                  )
                  OR
                  (
                      revoked_at IS NOT NULL
                      AND revoked_at >= granted_at
                      AND revoked_by IS NOT NULL
                      AND revocation_reason IS NOT NULL
                      AND LENGTH(TRIM(revocation_reason)) > 0
                  )
              )
      );

      CREATE UNIQUE INDEX uq_role_permissions_active
          ON role_permissions (role_id, permission_id)
          WHERE revoked_at IS NULL;

      CREATE INDEX idx_role_permissions_permission_id
          ON role_permissions (permission_id);
    `);

    // 017_create_investigations.sql
    await queryRunner.query(`
      CREATE TABLE investigations (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

          title VARCHAR(255) NOT NULL,
          description TEXT,

          status VARCHAR(30) NOT NULL DEFAULT 'OPEN',

          priority VARCHAR(20) NOT NULL DEFAULT 'MEDIUM',

          created_by UUID NOT NULL,

          version BIGINT NOT NULL DEFAULT 0,

          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

          CONSTRAINT chk_investigations_status
              CHECK (
                  status IN (
                      'OPEN',
                      'IN_PROGRESS',
                      'UNDER_REVIEW',
                      'CLOSED'
                  )
              ),

          CONSTRAINT chk_investigations_priority
              CHECK (
                  priority IN (
                      'LOW',
                      'MEDIUM',
                      'HIGH',
                      'CRITICAL'
                  )
              ),

          CONSTRAINT chk_investigations_title
              CHECK (LENGTH(TRIM(title)) > 0),

          CONSTRAINT chk_investigations_version
              CHECK (version >= 0),

          CONSTRAINT fk_investigations_created_by
              FOREIGN KEY (created_by)
              REFERENCES users(id)
              ON DELETE RESTRICT
      );
    `);

    // 018_create_investigation_assignments.sql
    await queryRunner.query(`
      CREATE TABLE investigation_assignments (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

          investigation_id UUID NOT NULL,
          investigator_id UUID NOT NULL,
          assigned_by UUID NOT NULL,

          assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

          ended_at TIMESTAMPTZ,
          ended_by UUID,
          end_reason TEXT,

          CONSTRAINT fk_assignment_investigation
              FOREIGN KEY (investigation_id)
              REFERENCES investigations(id)
              ON DELETE RESTRICT,

          CONSTRAINT fk_assignment_investigator
              FOREIGN KEY (investigator_id)
              REFERENCES users(id)
              ON DELETE RESTRICT,

          CONSTRAINT fk_assignment_assigned_by
              FOREIGN KEY (assigned_by)
              REFERENCES users(id)
              ON DELETE RESTRICT,

          CONSTRAINT fk_assignment_ended_by
              FOREIGN KEY (ended_by)
              REFERENCES users(id)
              ON DELETE RESTRICT,

          CONSTRAINT chk_assignment_end
              CHECK (
                  (
                      ended_at IS NULL
                      AND ended_by IS NULL
                      AND end_reason IS NULL
                  )
                  OR
                  (
                      ended_at IS NOT NULL
                      AND ended_at >= assigned_at
                      AND ended_by IS NOT NULL
                      AND end_reason IS NOT NULL
                      AND LENGTH(TRIM(end_reason)) > 0
                  )
              )
      );

      CREATE UNIQUE INDEX uq_investigation_active_assignment
          ON investigation_assignments (investigation_id)
          WHERE ended_at IS NULL;

      CREATE INDEX idx_assignments_investigator
          ON investigation_assignments (investigator_id);
    `);

    // 019_create_investigation_status_history.sql
    await queryRunner.query(`
      CREATE TABLE investigation_status_history (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

          investigation_id UUID NOT NULL,
          actor_id UUID NOT NULL,

          event_type VARCHAR(50) NOT NULL,

          previous_status VARCHAR(30),
          current_status VARCHAR(30) NOT NULL,

          reason TEXT,

          version BIGINT NOT NULL,

          occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

          CONSTRAINT fk_history_investigation
              FOREIGN KEY (investigation_id)
              REFERENCES investigations(id)
              ON DELETE RESTRICT,

          CONSTRAINT fk_history_actor
              FOREIGN KEY (actor_id)
              REFERENCES users(id)
              ON DELETE RESTRICT,

          CONSTRAINT uq_history_investigation_version
              UNIQUE (investigation_id, version),

          CONSTRAINT chk_history_version
              CHECK (version >= 0),

          CONSTRAINT chk_history_transition
              CHECK (
                  (
                      event_type = 'CASE_CREATED'
                      AND previous_status IS NULL
                      AND current_status = 'OPEN'
                      AND version = 0
                  )
                  OR
                  (
                      previous_status IS NOT NULL
                      AND version > 0
                      AND (
                          (
                              event_type = 'CASE_STARTED'
                              AND previous_status = 'OPEN'
                              AND current_status = 'IN_PROGRESS'
                          )
                          OR
                          (
                              event_type = 'CASE_SUBMITTED'
                              AND previous_status = 'IN_PROGRESS'
                              AND current_status = 'UNDER_REVIEW'
                          )
                          OR
                          (
                              event_type = 'CASE_CLOSED'
                              AND previous_status = 'UNDER_REVIEW'
                              AND current_status = 'CLOSED'
                          )
                          OR
                          (
                              event_type = 'CASE_REJECTED'
                              AND previous_status = 'UNDER_REVIEW'
                              AND current_status = 'IN_PROGRESS'
                          )
                          OR
                          (
                              event_type = 'CASE_REOPENED'
                              AND previous_status = 'CLOSED'
                              AND current_status = 'IN_PROGRESS'
                          )
                      )
                  )
              ),

          CONSTRAINT chk_history_reason
              CHECK (
                  event_type NOT IN ('CASE_REJECTED', 'CASE_REOPENED')
                  OR (
                      reason IS NOT NULL
                      AND LENGTH(TRIM(reason)) > 0
                  )
              )
      );
    `);

    // 021_create_persons_and_participants.sql
    await queryRunner.query(`
      CREATE TABLE persons (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

          full_name VARCHAR(255) NOT NULL,
          date_of_birth DATE,

          created_by UUID NOT NULL
              REFERENCES users(id) ON DELETE RESTRICT,

          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

          CONSTRAINT chk_person_name
              CHECK (LENGTH(TRIM(full_name)) > 0)
      );


      CREATE TABLE investigation_persons (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

          investigation_id UUID NOT NULL
              REFERENCES investigations(id) ON DELETE RESTRICT,

          person_id UUID NOT NULL
              REFERENCES persons(id) ON DELETE RESTRICT,

          added_by UUID NOT NULL
              REFERENCES users(id) ON DELETE RESTRICT,

          added_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

          CONSTRAINT uq_investigation_person
              UNIQUE (investigation_id, person_id)
      );


      CREATE TABLE investigation_person_roles (
          investigation_person_id UUID NOT NULL
              REFERENCES investigation_persons(id) ON DELETE RESTRICT,

          role VARCHAR(30) NOT NULL,

          assigned_by UUID NOT NULL
              REFERENCES users(id) ON DELETE RESTRICT,

          assigned_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

          PRIMARY KEY (investigation_person_id, role),

          CONSTRAINT chk_person_role
              CHECK (
                  role IN (
                      'SUSPECT',
                      'VICTIM',
                      'WITNESS',
                      'RELATED_PERSON'
                  )
              )
      );

      CREATE INDEX idx_investigation_persons_person
          ON investigation_persons(person_id);
    `);

    // 022_create_person_relationships.sql
    await queryRunner.query(`
      CREATE TABLE person_relationships (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

          investigation_id UUID NOT NULL,

          source_person_id UUID NOT NULL,
          target_person_id UUID NOT NULL,

          relationship_type VARCHAR(50) NOT NULL,

          description TEXT,

          verification_status VARCHAR(20)
              NOT NULL DEFAULT 'UNVERIFIED',

          recorded_by UUID NOT NULL
              REFERENCES users(id) ON DELETE RESTRICT,

          recorded_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

          CONSTRAINT fk_relationship_source
              FOREIGN KEY (
                  investigation_id,
                  source_person_id
              )
              REFERENCES investigation_persons (
                  investigation_id,
                  person_id
              ) ON DELETE RESTRICT,

          CONSTRAINT fk_relationship_target
              FOREIGN KEY (
                  investigation_id,
                  target_person_id
              )
              REFERENCES investigation_persons (
                  investigation_id,
                  person_id
              ) ON DELETE RESTRICT,

          CONSTRAINT chk_relationship_self
              CHECK (source_person_id <> target_person_id),

          CONSTRAINT chk_relationship_type
              CHECK (
                  relationship_type IN (
                      'KNOWS',
                      'RELATED_TO',
                      'EMPLOYED_BY',
                      'TRANSFERRED_TO'
                  )
              ),

          CONSTRAINT chk_relationship_verification
              CHECK (
                  verification_status IN (
                      'UNVERIFIED',
                      'CORROBORATED',
                      'DISPUTED'
                  )
              ),

          CONSTRAINT uq_person_relationship
              UNIQUE (
                  investigation_id,
                  source_person_id,
                  target_person_id,
                  relationship_type
              )
      );

      CREATE INDEX idx_relationship_target
          ON person_relationships (
              investigation_id,
              target_person_id
          );
    `);

    // 023_create_evidence.sql
    await queryRunner.query(`
      CREATE TABLE evidence (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

          investigation_id UUID NOT NULL
              REFERENCES investigations(id) ON DELETE RESTRICT,

          uploaded_by UUID NOT NULL
              REFERENCES users(id) ON DELETE RESTRICT,

          original_filename VARCHAR(255) NOT NULL,
          content_type VARCHAR(150) NOT NULL,

          storage_key TEXT NOT NULL UNIQUE,

          size_bytes BIGINT NOT NULL,
          sha256 BYTEA NOT NULL,

          description TEXT,

          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

          CONSTRAINT chk_evidence_size
              CHECK (size_bytes >= 0),

          CONSTRAINT chk_evidence_hash
              CHECK (OCTET_LENGTH(sha256) = 32),

          CONSTRAINT uq_evidence_investigation_id
              UNIQUE (investigation_id, id)
      );
    `);

    // 024_create_evidence_custody_events.sql
    await queryRunner.query(`
      CREATE TABLE evidence_custody_events (
          id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

          evidence_id UUID NOT NULL
              REFERENCES evidence(id) ON DELETE RESTRICT,

          actor_id UUID NOT NULL
              REFERENCES users(id) ON DELETE RESTRICT,

          event_type VARCHAR(40) NOT NULL,

          from_custodian_id UUID
              REFERENCES users(id) ON DELETE RESTRICT,

          to_custodian_id UUID
              REFERENCES users(id) ON DELETE RESTRICT,

          reason TEXT,

          occurred_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

          CONSTRAINT chk_custody_event_type
              CHECK (
                  event_type IN (
                      'REGISTERED',
                      'ACCESSED',
                      'TRANSFERRED',
                      'INTEGRITY_VERIFIED',
                      'INTEGRITY_FAILED'
                  )
              ),

          CONSTRAINT chk_custody_transfer
              CHECK (
                  (
                      event_type = 'TRANSFERRED'
                      AND from_custodian_id IS NOT NULL
                      AND to_custodian_id IS NOT NULL
                      AND from_custodian_id <> to_custodian_id
                      AND reason IS NOT NULL
                      AND LENGTH(TRIM(reason)) > 0
                  )
                  OR
                  (
                      event_type <> 'TRANSFERRED'
                      AND from_custodian_id IS NULL
                      AND to_custodian_id IS NULL
                  )
              )
      );

      CREATE INDEX idx_custody_evidence_time
          ON evidence_custody_events (
              evidence_id,
              occurred_at
          );
    `);

    // 025_create_relationship_evidence.sql
    await queryRunner.query(`
      ALTER TABLE person_relationships
      ADD CONSTRAINT uq_relationship_investigation_id
          UNIQUE (investigation_id, id);

      CREATE TABLE relationship_evidence (
          investigation_id UUID NOT NULL,
          relationship_id UUID NOT NULL,
          evidence_id UUID NOT NULL,

          linked_by UUID NOT NULL
              REFERENCES users(id) ON DELETE RESTRICT,

          linked_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

          PRIMARY KEY (relationship_id, evidence_id),

          FOREIGN KEY (investigation_id, relationship_id)
              REFERENCES person_relationships (
                  investigation_id, id
              ) ON DELETE RESTRICT,

          FOREIGN KEY (investigation_id, evidence_id)
              REFERENCES evidence (
                  investigation_id, id
              ) ON DELETE RESTRICT
      );
    `);
  }

  async down(): Promise<void> {
    throw new Error(
      'Refusing to drop the CaseFlow baseline. Use an approved recovery plan.',
    );
  }
}
