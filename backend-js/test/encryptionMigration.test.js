const test = require('node:test');
const assert = require('node:assert/strict');
const { Sequelize, QueryTypes } = require('sequelize');
const encryptionService = require('../services/encryptionService');
const { migrateSensitiveData } = require('../scripts/migrate-sensitive-data');

const testKey = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

test('sensitive-data migration is dry-run by default, requires backup confirmation, applies atomically, and is idempotent', async t => {
  process.env.ENCRYPTION_KEY = testKey;
  const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false });
  t.after(() => sequelize.close());
  await sequelize.query('CREATE TABLE patients (id TEXT PRIMARY KEY, dob DATE, blood_group TEXT)');
  await sequelize.query('CREATE TABLE clinical_entries (id TEXT PRIMARY KEY, value TEXT, reference_range TEXT)');
  await sequelize.query('CREATE TABLE timeline_entries (id TEXT PRIMARY KEY, title TEXT, description TEXT, doctor_name TEXT, facility TEXT)');
  await sequelize.query("INSERT INTO patients VALUES ('p1', '2000-01-02', 'O+')");
  await sequelize.query("INSERT INTO clinical_entries VALUES ('c1', 'synthetic result', NULL)");
  await sequelize.query("INSERT INTO timeline_entries VALUES ('t1', 'Visit', 'synthetic note', 'Doctor', 'Clinic')");

  const preview = await migrateSensitiveData(sequelize);
  assert.equal(preview.patients.fields_encrypted, 2);
  let [patient] = await sequelize.query('SELECT dob FROM patients', { type: QueryTypes.SELECT });
  assert.equal(patient.dob, '2000-01-02');
  await assert.rejects(() => migrateSensitiveData(sequelize, { apply: true }), /backup confirmation/);

  const applied = await migrateSensitiveData(sequelize, { apply: true, backupConfirmed: true });
  assert.equal(applied.patients.fields_encrypted, 2);
  [patient] = await sequelize.query('SELECT dob, blood_group FROM patients', { type: QueryTypes.SELECT });
  assert.equal(encryptionService.decrypt(patient.dob), '2000-01-02');
  assert.equal(encryptionService.decrypt(patient.blood_group), 'O+');

  const repeated = await migrateSensitiveData(sequelize, { apply: true, backupConfirmed: true });
  assert.equal(repeated.patients.fields_encrypted, 0);
  assert.equal(repeated.clinical_entries.fields_encrypted, 0);
  assert.equal(repeated.timeline_entries.fields_encrypted, 0);
});

test('PostgreSQL migration converts legacy DATE DOB to TEXT before encrypting values', async () => {
  process.env.ENCRYPTION_KEY = testKey;
  const statements = [];
  const sequelize = {
    getDialect: () => 'postgres',
    query: async (sql, options) => {
      statements.push(sql);
      if (options?.type === QueryTypes.SELECT) return [];
      return [];
    },
    transaction: async callback => callback({})
  };

  await migrateSensitiveData(sequelize, { apply: true, backupConfirmed: true });
  assert.match(statements[0], /ALTER TABLE "patients" ALTER COLUMN "dob" TYPE TEXT/);
  assert.match(statements[1], /SELECT "id", "dob", "blood_group" FROM "patients"/);
});
