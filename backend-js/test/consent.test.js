require('./modelMocks');
const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const authRouter = require('../routers/access');
const { AccessRequest, Patient } = require('../models');

const secret = 'test-only-secret-that-is-at-least-32-bytes-long';
function token(id, type) {
  const sid = require('node:crypto').randomUUID();
  require('../models').RefreshSession._rows.push({ id: sid, family_id: sid, user_id: id, user_type: type, expires_at: new Date(Date.now() + 3600000), consumed_at: null, revoked_at: null });
  return jwt.sign({ sub: id, type, sid }, secret, { expiresIn: '5m' });
}

test('access approval and revocation are patient-owned and consent-scoped', async (t) => {
  process.env.JWT_SECRET = secret;
  const patientFind = Patient.findByPk;
  const doctorFind = require('../models').Doctor.findByPk;
  const accessFind = AccessRequest.findOne;
  t.after(() => { Patient.findByPk = patientFind; require('../models').Doctor.findByPk = doctorFind; AccessRequest.findOne = accessFind; });

  const pending = {
    id: '11111111-1111-4111-8111-111111111111',
    patient_id: 'patient-1',
    status: 'Requested',
    save: async function () { this.saved = true; }
  };
  const approved = {
    id: '22222222-2222-4222-8222-222222222222',
    patient_id: 'patient-1',
    status: 'Approved',
    save: async function () { this.saved = true; }
  };

  AccessRequest.findOne = async ({ where }) => {
    if (where.status === 'Requested' && where.patient_id === 'patient-1') return pending;
    if (where.status === 'Approved' && where.patient_id === 'patient-1') return approved;
    return null;
  };
  Patient.findByPk = async id => ({ id });
  require('../models').Doctor.findByPk = async id => ({ id });

  const app = express();
  app.use(express.json());
  app.use('/access', authRouter);

  assert.equal((await request(app).post('/access/approve/' + pending.id)
    .set('Authorization', 'Bearer ' + token('doctor-1', 'doctor'))).status, 403);
  assert.equal((await request(app).post('/access/approve/' + pending.id)
    .set('Authorization', 'Bearer ' + token('other-patient', 'patient'))).status, 404);
  assert.equal((await request(app).post('/access/approve/' + pending.id)
    .set('Authorization', 'Bearer ' + token('patient-1', 'patient'))).status, 200);
  assert.equal(pending.status, 'Approved');

  assert.equal((await request(app).post('/access/revoke/' + approved.id)
    .set('Authorization', 'Bearer ' + token('patient-1', 'patient'))).status, 200);
  assert.equal(approved.status, 'Revoked');
  assert.equal((await request(app).post('/access/revoke/' + approved.id)
    .set('Authorization', 'Bearer ' + token('doctor-1', 'doctor'))).status, 403);
});
