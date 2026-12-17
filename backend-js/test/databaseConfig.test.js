const test = require('node:test');
const assert = require('node:assert/strict');
const { createDatabaseConnection } = require('../services/databaseConfig');

test('local development defaults to a project-local SQLite database', async t => {
  const sequelize = createDatabaseConnection({ NODE_ENV: 'development' });
  t.after(() => sequelize.close());
  assert.equal(sequelize.getDialect(), 'sqlite');
});

test('production refuses to start without an explicit PostgreSQL URL', () => {
  assert.throws(() => createDatabaseConnection({ NODE_ENV: 'production' }), /DATABASE_URL is required/);
});

test('production PostgreSQL requires verified TLS by default', async t => {
  const sequelize = createDatabaseConnection({
    NODE_ENV: 'production',
    DATABASE_URL: 'postgres://healthgrid:secret@db.example.test:5432/healthgrid'
  });
  t.after(() => sequelize.close());
  assert.equal(sequelize.getDialect(), 'postgres');
  assert.deepEqual(sequelize.options.dialectOptions.ssl, { require: true, rejectUnauthorized: true });
});

test('production cannot disable database TLS', () => {
  assert.throws(() => createDatabaseConnection({
    NODE_ENV: 'production',
    DATABASE_URL: 'postgres://healthgrid:secret@db.example.test:5432/healthgrid',
    DATABASE_SSL: 'false'
  }), /DATABASE_SSL=true is required/);
});

test('rejects non-PostgreSQL database URLs', () => {
  assert.throws(() => createDatabaseConnection({
    NODE_ENV: 'development',
    DATABASE_URL: 'mysql://localhost/healthgrid'
  }), /PostgreSQL protocol/);
});