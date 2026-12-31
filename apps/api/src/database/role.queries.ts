import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import { Role, RolePermission } from './entities/index.js';

// Reference-data reads only. Resource authorization belongs in the application.
@Injectable()
export class RoleQueries {
  constructor(
    @InjectRepository(Role) private readonly roles: Repository<Role>,
    @InjectRepository(RolePermission)
    private readonly grants: Repository<RolePermission>,
  ) {}

  findByCode(code: string) {
    return this.roles.findOneBy({ code });
  }

  async activePermissionCodes(roleCode: string): Promise<string[]> {
    const rows = await this.grants
      .createQueryBuilder('rp')
      .innerJoin('rp.role', 'role')
      .innerJoin('rp.permission', 'permission')
      .select('permission.code', 'code')
      .where('role.code = :roleCode', { roleCode })
      .andWhere('rp.revokedAt IS NULL')
      .orderBy('permission.code', 'ASC')
      .getRawMany<{ code: string }>();
    return rows.map(({ code }) => code);
  }
}
