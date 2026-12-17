require('./modelMocks');
const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const request = require('supertest');
const jwt = require('jsonwebtoken');
const recordsRouter = require('../routers/records');
const { Patient, AccessRequest, TimelineEntry } = require('../models');

const secret = 'record-test-secret-that-is-at-least-32-bytes';
const token = (id, type) => { const sid = require('node:crypto').randomUUID(); require('../models').RefreshSession._rows.push({ id: sid, family_id: sid, user_id: id, user_type: type, expires_at: new Date(Date.now() + 3600000), consumed_at: null, revoked_at: null }); return jwt.sign({ sub: id, type, sid }, secret, { expiresIn: '5m' }); };

test('record detail is hidden from unrelated patients and doctors without consent', async (t) => {
  process.env.JWT_SECRET = secret;
  const originalPatientFind = Patient.findByPk;
  const originalDoctorFind = require('../models').Doctor.findByPk;
  const originalGrantFind = AccessRequest.findOne;
  const originalRecordFind = TimelineEntry.findByPk;
  t.after(() => {
    Patient.findByPk = originalPatientFind;
    require('../models').Doctor.findByPk = originalDoctorFind;
    AccessRequest.findOne = originalGrantFind;
    TimelineEntry.findByPk = originalRecordFind;
  });

  const patientId = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const recordId = 'bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb';
  Patient.findByPk = async id => ({ id, doctor_id: 'primary-doctor' });
  require('../models').Doctor.findByPk = async id => ({ id });
  AccessRequest.findOne = async ({ where }) =>
    where.doctor_id === 'approved-doctor' && where.patient_id === patientId && where.status === 'Approved'
      ? { id: 'grant' }
      : null;
  TimelineEntry.findByPk = async id => id === recordId
    ? { id, patient_id: patientId, type: 'Lab', title: 'Synthetic fixture', description: 'No real patient data', date: '2026-01-01' }
    : null;

  const app = express();
  app.use('/records', recordsRouter);

  assert.equal((await request(app).get('/records/' + recordId)
    .set('Authorization', 'Bearer ' + token('another-patient', 'patient'))).status, 404);
  assert.equal((await request(app).get('/records/' + recordId)
    .set('Authorization', 'Bearer ' + token('unapproved-doctor', 'doctor'))).status, 404);
  assert.equal((await request(app).get('/records/' + recordId)
    .set('Authorization', 'Bearer ' + token('approved-doctor', 'doctor'))).status, 200);
  assert.equal((await request(app).get('/records/' + recordId)
    .set('Authorization', 'Bearer ' + token('primary-doctor', 'doctor'))).status, 200);
  assert.equal((await request(app).get('/records/' + recordId)
    .set('Authorization', 'Bearer ' + token(patientId, 'patient'))).status, 200);
});
