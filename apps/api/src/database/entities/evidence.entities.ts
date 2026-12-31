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
import { Investigation } from './investigation.entities.js';
import { PersonRelationship } from './person.entities.js';

@Entity('evidence')
@Unique('evidence_storage_key_key', ['storageKey'])
@Unique('uq_evidence_investigation_id', ['investigationId', 'id'])
@Check('chk_evidence_size', 'size_bytes >= 0')
@Check('chk_evidence_hash', 'octet_length(sha256) = 32')
export class Evidence {
  @PrimaryColumn(uuidPrimaryKey('evidence_pkey'))
  id: string;

  @Column('uuid', { name: 'investigation_id' })
  investigationId: string;

  @Column('uuid', { name: 'uploaded_by' })
  uploadedBy: string;

  @Column('varchar', { name: 'original_filename', length: 255 })
  originalFilename: string;

  @Column('varchar', { name: 'content_type', length: 150 })
  contentType: string;

  @Column('text', { name: 'storage_key' })
  storageKey: string;

  @Column('bigint', { name: 'size_bytes' })
  sizeBytes: string;

  @Column('bytea')
  sha256: Buffer;

  @Column('text', { nullable: true })
  description: string | null;

  @Column('timestamptz', { name: 'created_at', default: () => 'now()' })
  createdAt: Date;

  @ManyToOne(() => Investigation, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'investigation_id',
    foreignKeyConstraintName: 'evidence_investigation_id_fkey',
  })
  investigation?: Investigation;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'uploaded_by',
    foreignKeyConstraintName: 'evidence_uploaded_by_fkey',
  })
  uploader?: User | null;
}

@Entity('evidence_custody_events')
@Check(
  'chk_custody_event_type',
  "event_type IN ('REGISTERED', 'ACCESSED', 'TRANSFERRED', 'INTEGRITY_VERIFIED', 'INTEGRITY_FAILED')",
)
@Check(
  'chk_custody_transfer',
  `
  (event_type = 'TRANSFERRED'
   AND from_custodian_id IS NOT NULL AND to_custodian_id IS NOT NULL
   AND from_custodian_id <> to_custodian_id AND reason IS NOT NULL AND length(trim(reason)) > 0)
  OR (event_type <> 'TRANSFERRED' AND from_custodian_id IS NULL AND to_custodian_id IS NULL)
`,
)
@Index('idx_custody_evidence_time', ['evidenceId', 'occurredAt'])
export class EvidenceCustodyEvent {
  @PrimaryColumn(uuidPrimaryKey('evidence_custody_events_pkey'))
  id: string;

  @Column('uuid', { name: 'evidence_id' })
  evidenceId: string;

  @Column('uuid', { name: 'actor_id' })
  actorId: string;

  @Column('varchar', { name: 'event_type', length: 40 })
  eventType:
    | 'REGISTERED'
    | 'ACCESSED'
    | 'TRANSFERRED'
    | 'INTEGRITY_VERIFIED'
    | 'INTEGRITY_FAILED';

  @Column('uuid', { name: 'from_custodian_id', nullable: true })
  fromCustodianId: string | null;

  @Column('uuid', { name: 'to_custodian_id', nullable: true })
  toCustodianId: string | null;

  @Column('text', { nullable: true })
  reason: string | null;

  @Column('timestamptz', { name: 'occurred_at', default: () => 'now()' })
  occurredAt: Date;

  @ManyToOne(() => Evidence, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'evidence_id',
    foreignKeyConstraintName: 'evidence_custody_events_evidence_id_fkey',
  })
  evidence?: Evidence;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'actor_id',
    foreignKeyConstraintName: 'evidence_custody_events_actor_id_fkey',
  })
  actor?: User | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'from_custodian_id',
    foreignKeyConstraintName: 'evidence_custody_events_from_custodian_id_fkey',
  })
  fromCustodian?: User | null;

  @ManyToOne(() => User, { nullable: true, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'to_custodian_id',
    foreignKeyConstraintName: 'evidence_custody_events_to_custodian_id_fkey',
  })
  toCustodian?: User | null;
}

@Entity('relationship_evidence')
export class RelationshipEvidence {
  @Column('uuid', { name: 'investigation_id' })
  investigationId: string;

  @PrimaryColumn('uuid', {
    name: 'relationship_id',
    primaryKeyConstraintName: 'relationship_evidence_pkey',
  })
  relationshipId: string;

  @PrimaryColumn('uuid', {
    name: 'evidence_id',
    primaryKeyConstraintName: 'relationship_evidence_pkey',
  })
  evidenceId: string;

  @Column('uuid', { name: 'linked_by' })
  linkedBy: string;

  @Column('timestamptz', { name: 'linked_at', default: () => 'now()' })
  linkedAt: Date;

  @ManyToOne(() => PersonRelationship, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn([
    {
      name: 'investigation_id',
      referencedColumnName: 'investigationId',
      foreignKeyConstraintName:
        'relationship_evidence_investigation_id_relationship_id_fkey',
    },
    { name: 'relationship_id', referencedColumnName: 'id' },
  ])
  relationship?: PersonRelationship;

  @ManyToOne(() => Evidence, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn([
    {
      name: 'investigation_id',
      referencedColumnName: 'investigationId',
      foreignKeyConstraintName:
        'relationship_evidence_investigation_id_evidence_id_fkey',
    },
    { name: 'evidence_id', referencedColumnName: 'id' },
  ])
  evidence?: Evidence;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'linked_by',
    foreignKeyConstraintName: 'relationship_evidence_linked_by_fkey',
  })
  linker?: User | null;
}
