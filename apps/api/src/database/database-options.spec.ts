import { databaseOptions, portNumber } from './database-options.js';

const config = {
  DB_HOST: 'localhost',
  DB_PORT: '5432',
  DB_USERNAME: 'lab',
  DB_PASSWORD: ' test value ',
  DB_NAME: 'caseflow_orm_lab',
};

describe('database configuration', () => {
  it.each(Object.keys(config))(
    'rejects blank %s without exposing credentials',
    (key) => {
      expect(() => databaseOptions({ ...config, [key]: ' ' })).toThrow(
        `Missing ${key}`,
      );
    },
  );

  it.each(['', '0', '1.5', '65536', '5432x', '-2', '1e2'])(
    'rejects invalid port %s',
    (value) => {
      expect(() => portNumber('DB_PORT', value)).toThrow('DB_PORT');
    },
  );

  it('keeps destructive options off and preserves password whitespace', () => {
    expect(databaseOptions(config)).toMatchObject({
      password: config.DB_PASSWORD,
      port: 5432,
      synchronize: false,
      migrationsRun: false,
      dropSchema: false,
      installExtensions: false,
      migrationsTransactionMode: 'all',
      ssl: false,
    });
  });

  it('defaults to verified TLS in production and rejects ambiguous settings', () => {
    expect(databaseOptions({ ...config, NODE_ENV: 'production' }).ssl).toEqual({
      rejectUnauthorized: true,
    });
    expect(() => databaseOptions({ ...config, DB_SSL: 'yes' })).toThrow(
      'DB_SSL',
    );
  });
});
