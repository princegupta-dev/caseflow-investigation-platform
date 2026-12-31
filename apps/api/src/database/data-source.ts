import { DataSource } from 'typeorm';
import { databaseOptions } from './database-options.js';

// The TypeORM CLI expects exactly one uninitialized DataSource export.
export default new DataSource(databaseOptions());
