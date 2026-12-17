require('./modelMocks');
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const qrRouter = require('../routers/qr');
const { Doctor, QRToken, Patient, TimelineEntry, ClinicalEntry, ConsentLog } = require('../models');

const secret = 'qr-redemption-test-secret-that-is-32-bytes';

function token(id, type) {
  const sid = crypto.randomUUID();
  require('../models').RefreshSession._rows.push({
    id: sid,
    family_id: sid,
    user_id: id,
    user_type: type,
    expires_at: new Date(Date.now() + 3600000),
    family_expires_at: new Date(Date.now() + 3600000),
    consumed_at: null,
    revoked_at: null
  });
  return jwt.sign({ sub: id, type, sid }, secret, { expiresIn: '5m' });
}

test('QR redemption is doctor-only, one-time, scoped, and audited', async (t) => {
  process.env.JWT_SECRET = secret;
  const patientId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const doctorId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  const rawToken = crypto.randomBytes(32).toString('hex');
  const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
  const qrRow = {
    id: 'cccccccc-cccc-4ccc-8ccc-cccccccccccc',
    patient_id: patientId,
    token_hash: tokenHash,
    scope: 'last_6_months',
    expires_at: new Date(Date.now() + 60000),
    revoked: false,
    save: async function () {}
  };
  QRToken._rows.push(qrRow);
  const originalDoctorFind = Doctor.findByPk;
  const originalPatientFind = Patient.findByPk;
  const originalTimelineFind = TimelineEntry.findAll;
  const originalClinicalFind = ClinicalEntry.findAll;
  t.after(() => {
    Doctor.findByPk = originalDoctorFind;
    Patient.findByPk = originalPatientFind;
    TimelineEntry.findAll = originalTimelineFind;
    ClinicalEntry.findAll = originalClinicalFind;
    QRToken._rows.length = 0;
    ConsentLog._rows.length = 0;
  });

  Doctor.findByPk = async id => ({ id });
  Patient.findByPk = async id => id === patientId
    ? { name: 'Synthetic Patient', dob: '1990-01-01', gender: 'unspecified', blood_group: 'O+' }
    : { id };
  TimelineEntry.findAll = async options => {
    assert.ok(options.where.date);
    return [{ id: 'record-1', title: 'Synthetic visit' }];
  };
  ClinicalEntry.findAll = async options => {
    assert.ok(options.where.recorded_at);
    return [{ id: 'clinical-1', parameter: 'Synthetic test' }];
  };

  const app = express();
  app.use(express.json());
  app.use('/qr', qrRouter);

  const patientResponse = await request(app).post('/qr/redeem')
    .set('Authorization', 'Bearer ' + token(patientId, 'patient'))
    .send({ token: rawToken });
  assert.equal(patientResponse.status, 403);

  const attempts = await Promise.all([1, 2].map(() => request(app).post('/qr/redeem')
    .set('Authorization', 'Bearer ' + token(doctorId, 'doctor'))
    .send({ token: rawToken })));
  const response = attempts.find(attempt => attempt.status === 200);
  const denied = attempts.find(attempt => attempt.status === 404);
  assert.ok(response);
  assert.ok(denied);
  assert.equal(response.body.patient.name, 'Synthetic Patient');
  assert.equal(response.body.scope, 'last_6_months');
  assert.equal(response.body.timeline_records.length, 1);
  assert.equal(response.body.clinical_entries.length, 1);
  assert.equal(qrRow.revoked, true);
  assert.equal(ConsentLog._rows.length, 1);
  assert.equal(ConsentLog._rows[0].action, 'QR_REDEEMED');
});

test('QR redemption rejects malformed, unknown, and expired tokens', async () => {
  process.env.JWT_SECRET = secret;
  const originalDoctorFind = Doctor.findByPk;
  Doctor.findByPk = async id => ({ id });
  try {
    const app = express();
    app.use(express.json());
    app.use('/qr', qrRouter);
    const auth = 'Bearer ' + token('dddddddd-dddd-4ddd-8ddd-dddddddddddd', 'doctor');

    assert.equal((await request(app).post('/qr/redeem').set('Authorization', auth).send({ token: 'bad' })).status, 422);
    assert.equal((await request(app).post('/qr/redeem').set('Authorization', auth).send({ token: 'a'.repeat(64) })).status, 404);

    const expiredRawToken = crypto.randomBytes(32).toString('hex');
    QRToken._rows.push({
      id: 'eeeeeeee-eeee-4eee-8eee-eeeeeeeeeeee',
      patient_id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      token_hash: crypto.createHash('sha256').update(expiredRawToken).digest('hex'),
      scope: 'all',
      expires_at: new Date(Date.now() - 1000),
      revoked: false
    });
    assert.equal((await request(app).post('/qr/redeem').set('Authorization', auth).send({ token: expiredRawToken })).status, 404);
  } finally {
    Doctor.findByPk = originalDoctorFind;
    QRToken._rows.length = 0;
  }
});


