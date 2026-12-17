require('./modelMocks');
const test = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const request = require('supertest');
const bcrypt = require('bcryptjs');
const authRouter = require('../routers/auth');
const { Patient, Doctor } = require('../models');
const { isSessionActive } = require('../services/authSessionService');

const secret = 'auth-route-test-secret-with-at-least-32-bytes';

test('login, refresh, and logout preserve the mobile token response contract', async (t) => {
  process.env.JWT_SECRET = secret;
  const originalPatientFind = Patient.findOne;
  const originalDoctorFind = Doctor.findOne;
  const passwordHash = await bcrypt.hash('correct-password', 4);
  Patient.findOne = async ({ where }) => where.health_id === 'patient@example.test'
    ? { id: '11111111-1111-4111-8111-111111111111', name: 'Test Patient', password_hash: passwordHash }
    : null;
  Doctor.findOne = async () => null;
  t.after(() => {
    Patient.findOne = originalPatientFind;
    Doctor.findOne = originalDoctorFind;
  });

  const app = express();
  app.use(express.json());
  app.use('/auth', authRouter);

  const login = await request(app).post('/auth/login').send({
    identifier: 'patient@example.test',
    password: 'correct-password'
  });
  assert.equal(login.status, 200);
  assert.equal(typeof login.body.access_token, 'string');
  assert.equal(typeof login.body.refresh_token, 'string');
  assert.equal(login.body.expires_in, 900);
  assert.equal(login.body.user_type, 'patient');

  const refreshed = await request(app).post('/auth/refresh').send({
    refresh_token: login.body.refresh_token
  });
  assert.equal(refreshed.status, 200);
  assert.notEqual(refreshed.body.refresh_token, login.body.refresh_token);
  assert.equal(typeof refreshed.body.access_token, 'string');

  const replay = await request(app).post('/auth/refresh').send({
    refresh_token: login.body.refresh_token
  });
  assert.equal(replay.status, 401);
  const decoded = require('jsonwebtoken').decode(refreshed.body.access_token);
  assert.equal(await isSessionActive(decoded.sid, decoded.sub, decoded.type), false);

  const secondLogin = await request(app).post('/auth/login').send({
    identifier: 'patient@example.test',
    password: 'correct-password'
  });
  assert.equal(secondLogin.status, 200);
  const logout = await request(app).post('/auth/logout').send({
    refresh_token: secondLogin.body.refresh_token
  });
  assert.equal(logout.status, 200);
  const secondDecoded = require('jsonwebtoken').decode(secondLogin.body.access_token);
  assert.equal(await isSessionActive(secondDecoded.sid, secondDecoded.sub, secondDecoded.type), false);
});
