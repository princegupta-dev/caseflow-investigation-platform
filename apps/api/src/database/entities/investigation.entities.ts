import {
  Check,
  Column,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
  Unique,
} from 'typeorm';
import { uuidPrimaryKey } from './columns.js';
import { User } from './identity.entities.js';

@Entity('investigations')
@Check(
  'chk_investigations_status',
  "status IN ('OPEN', 'IN_PROGRESS', 'UNDER_REVIEW', 'CLOSED')",
)
@Check(
  'chk_investigations_priority',
  "priority IN ('LOW', 'MEDIUM', 'HIGH', 'CRITICAL')",
)
@Check('chk_investigations_title', 'length(trim(title)) > 0')
@Check('chk_investigations_version', 'version >= 0')
export class Investigation {
  @PrimaryColumn(uuidPrimaryKey('investigations_pkey'))
  id: string;

  @Column('varchar', { length: 255 })
  title: string;

  @Column('text', { nullable: true })
  description: string | null;

  @Column('varchar', { length: 30, default: 'OPEN' })
  status: 'OPEN' | 'IN_PROGRESS' | 'UNDER_REVIEW' | 'CLOSED';

  @Column('varchar', { length: 20, default: 'MEDIUM' })
  priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

  @Column('uuid', { name: 'created_by' })
  createdBy: string;

  // pg returns int8 as a decimal string. Advancing it is an explicit write.
  @Column('bigint', { default: 0 })
  version: string;

  @Column('timestamptz', { name: 'created_at', default: () => 'now()' })
  createdAt: Date;

  @Column('timestamptz', { name: 'updated_at', default: () => 'now()' })
  updatedAt: Date;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'created_by',
    foreignKeyConstraintName: 'fk_investigations_created_by',
  })
  creator?: User | null;
}

@Entity('investigation_assignments')
@Check(
  'chk_assignment_end',
  `
  (ended_at IS NULL AND ended_by IS NULL AND end_reason IS NULL)
  OR (ended_at IS NOT NULL AND ended_at >= assigned_at AND ended_by IS NOT NULL
      AND end_reason IS NOT NULL AND length(trim(end_reason)) > 0)
`,
)
@Index('uq_investigation_active_assignment', ['investigationId'], {
  unique: true,
  where: 'ended_at IS NULL',
})
@Index('idx_assignments_investigator', ['investigatorId'])
export class InvestigationAssignment {
  @PrimaryColumn(uuidPrimaryKey('investigation_assignments_pkey'))
  id: string;

  @Column('uuid', { name: 'investigation_id' })
  investigationId: string;

  @Column('uuid', { name: 'investigator_id' })
  investigatorId: string;

  @Column('uuid', { name: 'assigned_by' })
  assignedBy: string;

  @Column('timestamptz', { name: 'assigned_at', default: () => 'now()' })
  assignedAt: Date;

  @Column('timestamptz', { name: 'ended_at', nullable: true })
  endedAt: Date | null;

  @Column('uuid', { name: 'ended_by', nullable: true })
  endedBy: string | null;

  @Column('text', { name: 'end_reason', nullable: true })
  endReason: string | null;

  @ManyToOne(() => Investigation, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'investigation_id',
    foreignKeyConstraintName: 'fk_assignment_investigation',
  })
  investigation?: Investigation;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'investigator_id',
    foreignKeyConstraintName: 'fk_assignment_investigator',
  })
  investigator?: User | null;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'assigned_by',
    foreignKeyConstraintName: 'fk_assignment_assigned_by',
  })
  assigner?: User | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'ended_by',
    foreignKeyConstraintName: 'fk_assignment_ended_by',
  })
  ender?: User | null;
}

@Entity('investigation_status_history')
@Unique('uq_history_investigation_version', ['investigationId', 'version'])
@Check('chk_history_version', 'version >= 0')
@Check(
  'chk_history_transition',
  `
  (event_type = 'CASE_CREATED' AND previous_status IS NULL
   AND current_status = 'OPEN' AND version = 0)
  OR (previous_status IS NOT NULL AND version > 0 AND (
    (event_type = 'CASE_STARTED' AND previous_status = 'OPEN' AND current_status = 'IN_PROGRESS')
    OR (event_type = 'CASE_SUBMITTED' AND previous_status = 'IN_PROGRESS' AND current_status = 'UNDER_REVIEW')
    OR (event_type = 'CASE_CLOSED' AND previous_status = 'UNDER_REVIEW' AND current_status = 'CLOSED')
    OR (event_type = 'CASE_REJECTED' AND previous_status = 'UNDER_REVIEW' AND current_status = 'IN_PROGRESS')
    OR (event_type = 'CASE_REOPENED' AND previous_status = 'CLOSED' AND current_status = 'IN_PROGRESS')
  ))
`,
)
@Check(
  'chk_history_reason',
  `
  event_type NOT IN ('CASE_REJECTED', 'CASE_REOPENED')
  OR (reason IS NOT NULL AND length(trim(reason)) > 0)
`,
)
export class InvestigationStatusHistory {
  @PrimaryColumn(uuidPrimaryKey('investigation_status_history_pkey'))
  id: string;

  @Column('uuid', { name: 'investigation_id' })
  investigationId: string;

  @Column('uuid', { name: 'actor_id' })
  actorId: string;

  @Column('varchar', { name: 'event_type', length: 50 })
  eventType:
    | 'CASE_CREATED'
    | 'CASE_STARTED'
    | 'CASE_SUBMITTED'
    | 'CASE_CLOSED'
    | 'CASE_REJECTED'
    | 'CASE_REOPENED';

  @Column('varchar', { name: 'previous_status', length: 30, nullable: true })
  previousStatus: Investigation['status'] | null;

  @Column('varchar', { name: 'current_status', length: 30 })
  currentStatus: Investigation['status'];

  @Column('text', { nullable: true })
  reason: string | null;

  @Column('bigint')
  version: string;

  @Column('timestamptz', { name: 'occurred_at', default: () => 'now()' })
  occurredAt: Date;

  @ManyToOne(() => Investigation, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'investigation_id',
    foreignKeyConstraintName: 'fk_history_investigation',
  })
  investigation?: Investigation;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'actor_id',
    foreignKeyConstraintName: 'fk_history_actor',
  })
  actor?: User | null;
}
