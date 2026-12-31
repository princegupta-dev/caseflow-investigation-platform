import {
  Check,
  Column,
  DeleteDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  Unique,
} from 'typeorm';
import { uuidPrimaryKey } from './columns.js';

// A left join can hide a soft-deleted user even when its FK is required.
// User relations distinguish an unloaded value (undefined) from a missing row (null).
@Entity('users')
@Check('chk_users_status', "status IN ('active', 'blocked')")
// The baseline owns the unique LOWER(email) expression WHERE deleted_at IS NULL.
@Index('uq_users_active_email', { synchronize: false })
export class User {
  @PrimaryColumn(uuidPrimaryKey('users_pkey'))
  id: string;

  @Column('varchar', { length: 255 })
  email: string;

  @Column('varchar', { name: 'first_name', length: 100 })
  firstName: string;

  @Column('varchar', { name: 'last_name', length: 100, nullable: true })
  lastName: string | null;

  @Column('varchar', { length: 20, default: 'active' })
  status: 'active' | 'blocked';

  @Column('timestamptz', { name: 'created_at', default: () => 'now()' })
  createdAt: Date;

  @Column('timestamptz', { name: 'updated_at', default: () => 'now()' })
  updatedAt: Date;

  @DeleteDateColumn({ name: 'deleted_at', type: 'timestamptz', nullable: true })
  deletedAt: Date | null;
}

@Entity('roles')
@Unique('roles_code_key', ['code'])
export class Role {
  @PrimaryColumn(uuidPrimaryKey('roles_pkey'))
  id: string;

  @Column('varchar', { length: 50 })
  code: string;

  @Column('varchar', { length: 100 })
  name: string;

  @Column('text', { nullable: true })
  description: string | null;

  @Column('timestamptz', { name: 'created_at', default: () => 'now()' })
  createdAt: Date;
}

@Entity('permissions')
@Unique('permissions_code_key', ['code'])
export class Permission {
  @PrimaryColumn(uuidPrimaryKey('permissions_pkey'))
  id: string;

  @Column('varchar', { length: 100 })
  code: string;

  @Column('varchar', { length: 150 })
  name: string;

  @Column('text', { nullable: true })
  description: string | null;

  @Column('timestamptz', { name: 'created_at', default: () => 'now()' })
  createdAt: Date;
}

const revocationCheck = `
  (revoked_at IS NULL AND revoked_by IS NULL AND revocation_reason IS NULL)
  OR (revoked_at IS NOT NULL AND revoked_at >= granted_at AND revoked_by IS NOT NULL
      AND revocation_reason IS NOT NULL AND length(trim(revocation_reason)) > 0)
`;

@Entity('user_roles')
@Check('chk_user_roles_revocation', revocationCheck)
@Index('uq_user_roles_active', ['userId', 'roleId'], {
  unique: true,
  where: 'revoked_at IS NULL',
})
@Index('idx_user_roles_role_id', ['roleId'])
export class UserRole {
  @PrimaryColumn(uuidPrimaryKey('user_roles_pkey'))
  id: string;

  @Column('uuid', { name: 'user_id' })
  userId: string;

  @Column('uuid', { name: 'role_id' })
  roleId: string;

  @Column('timestamptz', { name: 'granted_at', default: () => 'now()' })
  grantedAt: Date;

  @Column('uuid', { name: 'granted_by', nullable: true })
  grantedBy: string | null;

  @Column('timestamptz', { name: 'revoked_at', nullable: true })
  revokedAt: Date | null;

  @Column('uuid', { name: 'revoked_by', nullable: true })
  revokedBy: string | null;

  @Column('text', { name: 'revocation_reason', nullable: true })
  revocationReason: string | null;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'user_id',
    foreignKeyConstraintName: 'fk_user_roles_user',
  })
  user?: User | null;

  @ManyToOne(() => Role, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'role_id',
    foreignKeyConstraintName: 'fk_user_roles_role',
  })
  role?: Role;

  @ManyToOne(() => User, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'granted_by',
    foreignKeyConstraintName: 'fk_user_roles_granted_by',
  })
  grantor?: User | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'revoked_by',
    foreignKeyConstraintName: 'fk_user_roles_revoked_by',
  })
  revoker?: User | null;
}

@Entity('role_permissions')
@Check('chk_role_permissions_revocation', revocationCheck)
@Index('uq_role_permissions_active', ['roleId', 'permissionId'], {
  unique: true,
  where: 'revoked_at IS NULL',
})
@Index('idx_role_permissions_permission_id', ['permissionId'])
export class RolePermission {
  @PrimaryColumn(uuidPrimaryKey('role_permissions_pkey'))
  id: string;

  @Column('uuid', { name: 'role_id' })
  roleId: string;

  @Column('uuid', { name: 'permission_id' })
  permissionId: string;

  @Column('timestamptz', { name: 'granted_at', default: () => 'now()' })
  grantedAt: Date;

  @Column('uuid', { name: 'granted_by', nullable: true })
  grantedBy: string | null;

  @Column('timestamptz', { name: 'revoked_at', nullable: true })
  revokedAt: Date | null;

  @Column('uuid', { name: 'revoked_by', nullable: true })
  revokedBy: string | null;

  @Column('text', { name: 'revocation_reason', nullable: true })
  revocationReason: string | null;

  @ManyToOne(() => Role, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'role_id',
    foreignKeyConstraintName: 'fk_role_permissions_role',
  })
  role?: Role;

  @ManyToOne(() => Permission, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'permission_id',
    foreignKeyConstraintName: 'fk_role_permissions_permission',
  })
  permission?: Permission;

  @ManyToOne(() => User, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'granted_by',
    foreignKeyConstraintName: 'fk_role_permissions_granted_by',
  })
  grantor?: User | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'revoked_by',
    foreignKeyConstraintName: 'fk_role_permissions_revoked_by',
  })
  revoker?: User | null;
}
