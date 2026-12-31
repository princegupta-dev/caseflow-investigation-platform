import { IsNull } from 'typeorm';
import {
  Evidence,
  EvidenceCustodyEvent,
  Investigation,
  InvestigationAssignment,
  InvestigationPerson,
  InvestigationPersonRole,
  InvestigationStatusHistory,
  Permission,
  Person,
  PersonRelationship,
  RelationshipEvidence,
  Role,
  RolePermission,
  User,
  UserRole,
} from '../src/database/entities/index.js';
import { createTestDataSource } from './test-data-source.js';

function expectViolation(
  query: Promise<unknown>,
  code: string,
  constraint: string,
) {
  return expect(query).rejects.toMatchObject({
    driverError: { code, constraint },
  });
}

describe('CaseFlow PostgreSQL mappings', () => {
  const db = createTestDataSource();
  const users = db.getRepository(User);
  const roles = db.getRepository(Role);
  const cases = db.getRepository(Investigation);
  const people = db.getRepository(Person);
  const participants = db.getRepository(InvestigationPerson);
  const evidence = db.getRepository(Evidence);
  let actor: User;

  function exhibit(investigationId: string) {
    return {
      investigationId,
      uploadedBy: actor.id,
      storageKey: `${investigationId}/file.bin`,
      originalFilename: 'file.bin',
      contentType: 'application/octet-stream',
      sizeBytes: '9007199254740993',
      sha256: Buffer.alloc(32, 0xff),
    };
  }

  beforeAll(async () => {
    await db.initialize();
    actor = await users.save({
      email: 'actor@example.test',
      firstName: 'Actor',
    });
  });

  afterAll(async () => {
    if (db.isInitialized) await db.destroy();
  });

  it('loads exactly the required active grants through explicit role and permission joins', async () => {
    const grants = db.getRepository(RolePermission);
    const active = await grants.find({
      where: { revokedAt: IsNull() },
      relations: { role: true, permission: true },
    });
    expect(await roles.count()).toBe(3);
    expect(await db.getRepository(Permission).count()).toBe(9);
    expect(
      active
        .map(({ role, permission }) => `${role?.code} ${permission?.code}`)
        .sort(),
    ).toEqual([
      'ADMINISTRATOR roles:assign',
      'ADMINISTRATOR users:manage',
      'INVESTIGATOR evidence:read',
      'INVESTIGATOR evidence:upload',
      'INVESTIGATOR investigations:create',
      'INVESTIGATOR investigations:read',
      'SUPERVISOR evidence:read',
      'SUPERVISOR investigations:close',
      'SUPERVISOR investigations:read',
      'SUPERVISOR investigations:reopen',
      'SUPERVISOR investigations:review',
    ]);
    const { roleId, permissionId } = active[0];
    await expectViolation(
      grants.insert({ roleId, permissionId }),
      '23505',
      'uq_role_permissions_active',
    );
  });

  it('enforces case-insensitive uniqueness until a user is soft-deleted', async () => {
    const first = await users.save({
      email: 'Staff@example.test',
      firstName: 'First',
    });
    const replacement = { email: 'staff@example.test', firstName: 'Second' };
    const where = { id: first.id };
    expect(await users.findOneByOrFail(where)).toMatchObject({
      lastName: null,
      status: 'active',
      createdAt: expect.any(Date),
      updatedAt: expect.any(Date),
      deletedAt: null,
    });
    await expectViolation(
      users.insert(replacement),
      '23505',
      'uq_users_active_email',
    );

    await users.softDelete(where);
    expect(await users.findOneBy(where)).toBeNull();
    const archived = await users.findOneOrFail({ where, withDeleted: true });
    expect(archived.deletedAt).toBeInstanceOf(Date);
    expect((await users.save(replacement)).id).not.toBe(first.id);
    await expectViolation(
      users.restore(where),
      '23505',
      'uq_users_active_email',
    );
  });

  it('protects revoked assignments and permits a new grant with a separate ID', async () => {
    const grants = db.getRepository(UserRole);
    const user = await users.save({
      email: 'investigator@example.test',
      firstName: 'Staff',
    });
    const role = await roles.findOneByOrFail({ code: 'INVESTIGATOR' });
    const pair = { userId: user.id, roleId: role.id };
    const first = await grants.save({ ...pair, grantedBy: actor.id });
    await expectViolation(grants.insert(pair), '23505', 'uq_user_roles_active');
    await expectViolation(
      grants.update(first.id, { revokedAt: () => 'CURRENT_TIMESTAMP' }),
      '23514',
      'chk_user_roles_revocation',
    );
    await grants.update(first.id, {
      revokedAt: () => 'CURRENT_TIMESTAMP',
      revokedBy: actor.id,
      revocationReason: 'Rotation',
    });
    await expectViolation(users.delete(user.id), '23503', 'fk_user_roles_user');
    const second = await grants.save({ ...pair, grantedBy: actor.id });
    expect(second.id).not.toBe(first.id);
    expect(await grants.countBy(pair)).toBe(2);
    expect(
      await grants.findOneByOrFail({ ...pair, revokedAt: IsNull() }),
    ).toMatchObject({ id: second.id });
    expect(await grants.findOneByOrFail({ id: first.id })).toMatchObject({
      revokedAt: expect.any(Date),
      revokedBy: actor.id,
      revocationReason: 'Rotation',
    });
  });

  it('allows a single active assignment and preserves prior assignments', async () => {
    const assignments = db.getRepository(InvestigationAssignment);
    const { id } = await cases.save({ title: 'Rotation', createdBy: actor.id });
    const input = {
      investigationId: id,
      investigatorId: actor.id,
      assignedBy: actor.id,
    };
    const first = await assignments.save({ ...input });
    await expectViolation(
      assignments.insert(input),
      '23505',
      'uq_investigation_active_assignment',
    );
    await assignments.update(first.id, {
      endedAt: () => 'CURRENT_TIMESTAMP',
      endedBy: actor.id,
      endReason: 'Shift ended',
    });
    await assignments.insert(input);
    expect(await assignments.countBy({ investigationId: id })).toBe(2);
    expect(
      await assignments.countBy({ investigationId: id, endedAt: IsNull() }),
    ).toBe(1);
  });

  it('preserves database defaults and rejects duplicate versions and illegal transitions', async () => {
    const history = db.getRepository(InvestigationStatusHistory);
    const created = await cases.save({ title: 'Opened', createdBy: actor.id });
    expect(created).toMatchObject({
      status: 'OPEN',
      priority: 'MEDIUM',
      version: '0',
    });
    const event = {
      investigationId: created.id,
      actorId: actor.id,
      eventType: 'CASE_CREATED',
      currentStatus: 'OPEN',
      version: created.version,
    } as const;
    await history.insert({ ...event });
    await expectViolation(
      history.insert(event),
      '23505',
      'uq_history_investigation_version',
    );
    await expectViolation(
      history.insert({
        ...event,
        version: '1',
        eventType: 'CASE_CLOSED',
        previousStatus: 'OPEN',
        currentStatus: 'CLOSED',
      }),
      '23514',
      'chk_history_transition',
    );
  });

  it('round-trips BIGINT and BYTEA and enforces digest length and transfer details', async () => {
    const custody = db.getRepository(EvidenceCustodyEvent);
    const { id } = await cases.save({ title: 'Exhibits', createdBy: actor.id });
    const file = exhibit(id);
    await expectViolation(
      evidence.insert({ ...file, sha256: Buffer.alloc(31) }),
      '23514',
      'chk_evidence_hash',
    );
    const saved = await evidence.save({ ...file });
    expect(await evidence.findOneByOrFail({ id: saved.id })).toMatchObject(
      file,
    );

    const event = { evidenceId: saved.id, actorId: actor.id };
    const registration = await custody.save({
      ...event,
      eventType: 'REGISTERED',
    });
    expect(registration.occurredAt).toBeInstanceOf(Date);
    await expectViolation(
      custody.insert({ ...event, eventType: 'TRANSFERRED' }),
      '23514',
      'chk_custody_transfer',
    );
  });

  it('preserves a date without a time zone and allows distinct roles for a participant', async () => {
    const classifications = db.getRepository(InvestigationPersonRole);
    const investigation = await cases.save({
      title: 'Roles',
      createdBy: actor.id,
    });
    const { id } = await people.save({
      fullName: 'Participant',
      createdBy: actor.id,
      dateOfBirth: '2000-02-29',
    });
    expect((await people.findOneByOrFail({ id })).dateOfBirth).toBe(
      '2000-02-29',
    );
    const participant = await participants.save({
      investigationId: investigation.id,
      personId: id,
      addedBy: actor.id,
    });
    const classification = {
      investigationPersonId: participant.id,
      assignedBy: actor.id,
    };
    await classifications.insert([
      { ...classification, role: 'WITNESS' },
      { ...classification, role: 'VICTIM' },
    ]);
    await expectViolation(
      classifications.insert({ ...classification, role: 'WITNESS' }),
      '23505',
      'investigation_person_roles_pkey',
    );
  });

  it('scopes participants, relationships and supporting evidence to one investigation', async () => {
    const relationships = db.getRepository(PersonRelationship);
    const links = db.getRepository(RelationshipEvidence);
    const [a, b] = await cases.save([
      { title: 'A', createdBy: actor.id },
      { title: 'B', createdBy: actor.id },
    ]);
    const [source, target] = await people.save([
      { fullName: 'First', createdBy: actor.id },
      { fullName: 'Second', createdBy: actor.id },
    ]);
    await participants.insert([
      { investigationId: a.id, personId: source.id, addedBy: actor.id },
      { investigationId: b.id, personId: target.id, addedBy: actor.id },
    ]);
    const edge = {
      investigationId: a.id,
      sourcePersonId: source.id,
      targetPersonId: target.id,
      relationshipType: 'KNOWS',
      recordedBy: actor.id,
    } as const;
    await expectViolation(
      relationships.insert(edge),
      '23503',
      'fk_relationship_target',
    );
    await participants.insert({
      investigationId: a.id,
      personId: target.id,
      addedBy: actor.id,
    });
    const relationship = await relationships.save({ ...edge });
    expect(relationship.verificationStatus).toBe('UNVERIFIED');

    const [local, foreign] = await evidence.save([
      exhibit(a.id),
      exhibit(b.id),
    ]);
    const link = {
      investigationId: a.id,
      relationshipId: relationship.id,
      linkedBy: actor.id,
    };
    await expectViolation(
      links.insert({ ...link, evidenceId: foreign.id }),
      '23503',
      'relationship_evidence_investigation_id_evidence_id_fkey',
    );
    await expectViolation(
      links.insert({ ...link, investigationId: b.id, evidenceId: foreign.id }),
      '23503',
      'relationship_evidence_investigation_id_relationship_id_fkey',
    );
    await links.insert({ ...link, evidenceId: local.id });
    const joined = await links.findOneOrFail({
      where: { relationshipId: relationship.id, evidenceId: local.id },
      relations: {
        relationship: { source: true, target: true },
        evidence: true,
      },
    });
    expect(joined).toMatchObject({
      linkedAt: expect.any(Date),
      relationship: {
        source: { investigationId: a.id, personId: source.id },
        target: { investigationId: a.id, personId: target.id },
      },
      evidence: { id: local.id, investigationId: a.id },
    });
  });
});
