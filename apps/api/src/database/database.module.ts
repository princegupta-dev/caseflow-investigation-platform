import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { databaseOptions } from './database-options.js';
import { Role, RolePermission } from './entities/index.js';
import { RoleQueries } from './role.queries.js';

@Module({
  imports: [
    TypeOrmModule.forRootAsync({
      useFactory: () => ({ ...databaseOptions(), retryAttempts: 2 }),
    }),
    TypeOrmModule.forFeature([Role, RolePermission]),
  ],
  providers: [RoleQueries],
  exports: [RoleQueries],
})
export class DatabaseModule {}
