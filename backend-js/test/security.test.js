require('./modelMocks');
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('crypto');
const encryptionService = require('../services/encryptionService');
const { canAccessPatient } = require('../routers/patientAccess');
const { Patient, AccessRequest } = require('../models');

const testKey = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';

test('AES-256-GCM encrypts, decrypts, and uses a fresh nonce', () => {
  process.env.ENCRYPTION_KEY = testKey;
  const plaintext = 'synthetic test record — not patient data';
  const first = encryptionService.encrypt(plaintext);
  const second = encryptionService.encrypt(plaintext);
  assert.notEqual(first, second);
  assert.match(first, /^v1:/);
  assert.equal(encryptionService.isEncrypted(first), true);
  assert.equal(encryptionService.isEncrypted('v1:ordinary-user-text'), false);
  assert.notEqual(first, plaintext);
  assert.equal(encryptionService.decrypt(first), plaintext);
  assert.equal(encryptionService.encrypt(null), null);
  assert.equal(encryptionService.decrypt(null), null);
});

test('AES-GCM rejects modified ciphertext', () => {
  process.env.ENCRYPTION_KEY = testKey;
  const parts = encryptionService.encrypt('synthetic').split(':');
  const ciphertext = Buffer.from(parts[3], 'base64');
  ciphertext[0] ^= 1;
  parts[3] = ciphertext.toString('base64');
  assert.throws(() => encryptionService.decrypt(parts.join(':')));
});

test('encryption refuses missing or malformed keys', () => {
  delete process.env.ENCRYPTION_KEY;
  assert.throws(() => encryptionService.encrypt('synthetic'), /ENCRYPTION_KEY/);
  process.env.ENCRYPTION_KEY = 'not-a-32-byte-key';
  assert.throws(() => encryptionService.encrypt('synthetic'), /ENCRYPTION_KEY/);
});

test('patient access is scoped to self and doctor grants', async (t) => {
  const patientFind = Patient.findByPk;
  const accessFind = AccessRequest.findOne;
  t.after(() => { Patient.findByPk = patientFind; AccessRequest.findOne = accessFind; });
  Patient.findByPk = async id => id === 'owned' ? { id, doctor_id: 'primary' } : { id, doctor_id: 'elsewhere' };
  AccessRequest.findOne = async ({ where }) => where.doctor_id === 'granted' && where.patient_id === 'shared' && where.status === 'Approved' ? { id: 'grant' } : null;
  assert.equal(await canAccessPatient({ id: 'p1', type: 'patient' }, 'p1'), true);
  assert.equal(await canAccessPatient({ id: 'p1', type: 'patient' }, 'p2'), false);
  assert.equal(await canAccessPatient({ id: 'primary', type: 'doctor' }, 'owned'), true);
  assert.equal(await canAccessPatient({ id: 'granted', type: 'doctor' }, 'shared'), true);
  assert.equal(await canAccessPatient({ id: 'denied', type: 'doctor' }, 'shared'), false);
  assert.equal(await canAccessPatient({ id: 'doctor', type: 'doctor' }, null), false);
  assert.equal(await canAccessPatient({ id: 'doctor', type: 'unknown' }, 'shared'), false);
  assert.equal(await canAccessPatient({ userId: 'p1', userType: 'patient' }, 'p1'), true);
  assert.equal(await canAccessPatient({ userId: 'primary', userType: 'doctor' }, 'owned'), true);
});

test('encrypted payload does not expose synthetic clinical text', () => {
  process.env.ENCRYPTION_KEY = testKey;
  const payload = encryptionService.encrypt('synthetic diagnosis');
  assert.equal(payload.includes('synthetic diagnosis'), false);
  assert.equal(crypto.createHash('sha256').update('probe').digest('hex').length, 64);
});
