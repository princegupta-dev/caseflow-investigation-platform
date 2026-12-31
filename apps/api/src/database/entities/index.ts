import {
  Permission,
  Role,
  RolePermission,
  User,
  UserRole,
} from './identity.entities.js';
import {
  Investigation,
  InvestigationAssignment,
  InvestigationStatusHistory,
} from './investigation.entities.js';
import {
  InvestigationPerson,
  InvestigationPersonRole,
  Person,
  PersonRelationship,
} from './person.entities.js';
import {
  Evidence,
  EvidenceCustodyEvent,
  RelationshipEvidence,
} from './evidence.entities.js';

export * from './identity.entities.js';
export * from './investigation.entities.js';
export * from './person.entities.js';
export * from './evidence.entities.js';

export const entities = [
  User,
  Role,
  UserRole,
  Permission,
  RolePermission,
  Investigation,
  InvestigationAssignment,
  InvestigationStatusHistory,
  Person,
  InvestigationPerson,
  InvestigationPersonRole,
  PersonRelationship,
  Evidence,
  EvidenceCustodyEvent,
  RelationshipEvidence,
];
