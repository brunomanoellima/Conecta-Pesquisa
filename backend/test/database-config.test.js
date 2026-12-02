import { test } from 'node:test';
import assert from 'node:assert/strict';
import { databaseOptions } from '../src/databaseConfig.js';

test('conexão remota exige PostgreSQL e valida certificado mesmo com sslmode na URI', () => {
  assert.throws(() => databaseOptions({}), /DATABASE_URL/);
  assert.throws(() => databaseOptions({ DATABASE_URL: 'mysql://user:pass@example.com/db' }), /PostgreSQL/);
  assert.throws(() => databaseOptions({ DATABASE_URL: 'postgres://user:pass@example.com/db', DB_SSL: 'false' }), /SSL/);
  const { url, options } = databaseOptions({ DATABASE_URL: 'postgres://user:pass@example.com/db?sslmode=no-verify' });
  assert.equal(options.dialectOptions.ssl.rejectUnauthorized, true);
  assert.equal(new URL(url).searchParams.has('sslmode'), false);
});

test('testes não usam DATABASE_URL de produção e exigem nome de banco dedicado', () => {
  assert.equal(databaseOptions({ NODE_ENV: 'test', DATABASE_URL: 'postgres://user:pass@example.com/production' }).url, 'sqlite::memory:');
  assert.throws(() => databaseOptions({ NODE_ENV: 'test', TEST_DATABASE_URL: 'postgres://user:pass@localhost/production' }), /_test/);
});
