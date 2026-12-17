const test = require('node:test');
const assert = require('node:assert/strict');
const { Sequelize, DataTypes, QueryTypes } = require('sequelize');
const encryptionService = require('../services/encryptionService');
const { applyEncryptionHooks } = require('../services/encryptedModelHooks');

const testKey = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

test('model hooks encrypt sensitive fields at rest and decrypt model results', async t => {
  process.env.ENCRYPTION_KEY = testKey;
  const sequelize = new Sequelize({ dialect: 'sqlite', storage: ':memory:', logging: false });
  t.after(() => sequelize.close());
  const Patient = sequelize.define('Patient', {
    id: { type: DataTypes.STRING, primaryKey: true },
    dob: DataTypes.TEXT,
    blood_group: DataTypes.TEXT
  }, { timestamps: false, tableName: 'patients' });
  applyEncryptionHooks(Patient, ['dob', 'blood_group']);
  await sequelize.sync();

  const created = await Patient.create({ id: 'patient-1', dob: '2000-01-02', blood_group: 'O+' });
  assert.equal(created.dob, '2000-01-02');
  assert.equal(created.blood_group, 'O+');

  const [stored] = await sequelize.query('SELECT dob, blood_group FROM patients', { type: QueryTypes.SELECT });
  assert.match(stored.dob, /^v1:/);
  assert.match(stored.blood_group, /^v1:/);
  assert.notEqual(stored.dob, '2000-01-02');

  const loaded = await Patient.findByPk('patient-1');
  assert.equal(loaded.dob, '2000-01-02');
  assert.equal(loaded.blood_group, 'O+');
  loaded.blood_group = 'A+';
  await loaded.save();
  assert.equal(loaded.blood_group, 'A+');
  const [updated] = await sequelize.query('SELECT blood_group FROM patients', { type: QueryTypes.SELECT });
  assert.equal(encryptionService.decrypt(updated.blood_group), 'A+');
});
