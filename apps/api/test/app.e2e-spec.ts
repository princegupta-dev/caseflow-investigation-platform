import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';
import { RoleQueries } from '../src/database/role.queries.js';
import { testDatabaseOptions } from './test-data-source.js';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    testDatabaseOptions();
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/ (GET)', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect('CaseFlow API is running');
  });

  it('resolves repositories through Nest and binds lookup values', async () => {
    const roles = app.get(RoleQueries);
    expect(await roles.findByCode('INVESTIGATOR')).toMatchObject({
      name: 'Investigator',
    });
    expect(await roles.activePermissionCodes('ADMINISTRATOR')).toEqual([
      'roles:assign',
      'users:manage',
    ]);
    const unknown = "role with ' quotes";
    expect(await roles.findByCode(unknown)).toBeNull();
    expect(await roles.activePermissionCodes(unknown)).toEqual([]);
  });

  afterAll(async () => {
    await app?.close();
  });
});
