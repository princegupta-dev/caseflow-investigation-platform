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

@Entity('persons')
@Check('chk_person_name', 'length(trim(full_name)) > 0')
export class Person {
  @PrimaryColumn(uuidPrimaryKey('persons_pkey'))
  id: string;

  @Column('varchar', { name: 'full_name', length: 255 })
  fullName: string;

  @Column('date', { name: 'date_of_birth', nullable: true })
  dateOfBirth: string | null;

  @Column('uuid', { name: 'created_by' })
  createdBy: string;

  @Column('timestamptz', { name: 'created_at', default: () => 'now()' })
  createdAt: Date;

  @Column('timestamptz', { name: 'updated_at', default: () => 'now()' })
  updatedAt: Date;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'created_by',
    foreignKeyConstraintName: 'persons_created_by_fkey',
  })
  creator?: User | null;
}

@Entity('investigation_persons')
@Unique('uq_investigation_person', ['investigationId', 'personId'])
@Index('idx_investigation_persons_person', ['personId'])
export class InvestigationPerson {
  @PrimaryColumn(uuidPrimaryKey('investigation_persons_pkey'))
  id: string;

  @Column('uuid', { name: 'investigation_id' })
  investigationId: string;

  @Column('uuid', { name: 'person_id' })
  personId: string;

  @Column('uuid', { name: 'added_by' })
  addedBy: string;

  @Column('timestamptz', { name: 'added_at', default: () => 'now()' })
  addedAt: Date;

  @ManyToOne(() => Investigation, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'investigation_id',
    foreignKeyConstraintName: 'investigation_persons_investigation_id_fkey',
  })
  investigation?: Investigation;

  @ManyToOne(() => Person, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'person_id',
    foreignKeyConstraintName: 'investigation_persons_person_id_fkey',
  })
  person?: Person;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'added_by',
    foreignKeyConstraintName: 'investigation_persons_added_by_fkey',
  })
  addedByUser?: User | null;
}

@Entity('investigation_person_roles')
@Check(
  'chk_person_role',
  "role IN ('SUSPECT', 'VICTIM', 'WITNESS', 'RELATED_PERSON')",
)
export class InvestigationPersonRole {
  @PrimaryColumn('uuid', {
    name: 'investigation_person_id',
    primaryKeyConstraintName: 'investigation_person_roles_pkey',
  })
  investigationPersonId: string;

  @PrimaryColumn('varchar', {
    length: 30,
    primaryKeyConstraintName: 'investigation_person_roles_pkey',
  })
  role: 'SUSPECT' | 'VICTIM' | 'WITNESS' | 'RELATED_PERSON';

  @Column('uuid', { name: 'assigned_by' })
  assignedBy: string;

  @Column('timestamptz', { name: 'assigned_at', default: () => 'now()' })
  assignedAt: Date;

  @ManyToOne(() => InvestigationPerson, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn({
    name: 'investigation_person_id',
    foreignKeyConstraintName:
      'investigation_person_roles_investigation_person_id_fkey',
  })
  investigationPerson?: InvestigationPerson;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'assigned_by',
    foreignKeyConstraintName: 'investigation_person_roles_assigned_by_fkey',
  })
  assigner?: User | null;
}

@Entity('person_relationships')
@Check('chk_relationship_self', 'source_person_id <> target_person_id')
@Check(
  'chk_relationship_type',
  "relationship_type IN ('KNOWS', 'RELATED_TO', 'EMPLOYED_BY', 'TRANSFERRED_TO')",
)
@Check(
  'chk_relationship_verification',
  "verification_status IN ('UNVERIFIED', 'CORROBORATED', 'DISPUTED')",
)
@Unique('uq_person_relationship', [
  'investigationId',
  'sourcePersonId',
  'targetPersonId',
  'relationshipType',
])
@Unique('uq_relationship_investigation_id', ['investigationId', 'id'])
@Index('idx_relationship_target', ['investigationId', 'targetPersonId'])
export class PersonRelationship {
  @PrimaryColumn(uuidPrimaryKey('person_relationships_pkey'))
  id: string;

  @Column('uuid', { name: 'investigation_id' })
  investigationId: string;

  @Column('uuid', { name: 'source_person_id' })
  sourcePersonId: string;

  @Column('uuid', { name: 'target_person_id' })
  targetPersonId: string;

  @Column('varchar', { name: 'relationship_type', length: 50 })
  relationshipType: 'KNOWS' | 'RELATED_TO' | 'EMPLOYED_BY' | 'TRANSFERRED_TO';

  @Column('text', { nullable: true })
  description: string | null;

  @Column('varchar', {
    name: 'verification_status',
    length: 20,
    default: 'UNVERIFIED',
  })
  verificationStatus: 'UNVERIFIED' | 'CORROBORATED' | 'DISPUTED';

  @Column('uuid', { name: 'recorded_by' })
  recordedBy: string;

  @Column('timestamptz', { name: 'recorded_at', default: () => 'now()' })
  recordedAt: Date;

  // Both endpoints reference participation in this investigation.
  @ManyToOne(() => InvestigationPerson, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn([
    {
      name: 'investigation_id',
      referencedColumnName: 'investigationId',
      foreignKeyConstraintName: 'fk_relationship_source',
    },
    { name: 'source_person_id', referencedColumnName: 'personId' },
  ])
  source?: InvestigationPerson;

  @ManyToOne(() => InvestigationPerson, {
    nullable: false,
    onDelete: 'RESTRICT',
  })
  @JoinColumn([
    {
      name: 'investigation_id',
      referencedColumnName: 'investigationId',
      foreignKeyConstraintName: 'fk_relationship_target',
    },
    { name: 'target_person_id', referencedColumnName: 'personId' },
  ])
  target?: InvestigationPerson;

  @ManyToOne(() => User, { nullable: false, onDelete: 'RESTRICT' })
  @JoinColumn({
    name: 'recorded_by',
    foreignKeyConstraintName: 'person_relationships_recorded_by_fkey',
  })
  recorder?: User | null;
}
