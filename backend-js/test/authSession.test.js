require('./modelMocks');
const test = require('node:test');
const assert = require('node:assert/strict');
const jwt = require('jsonwebtoken');
const { RefreshSession } = require('../models');
const { createSession, rotateRefreshToken, revokeRefreshToken, isSessionActive, hashToken } = require('../services/authSessionService');

const user = { id: '11111111-1111-4111-8111-111111111111', type: 'patient' };

test.beforeEach(() => {
  RefreshSession._rows.length = 0;
  process.env.JWT_SECRET = 'test-secret-that-is-at-least-thirty-two-bytes-long';
});

test('login creates short-lived access token and stores only refresh-token hash', async () => {
  const tokens = await createSession(user);
  const decoded = jwt.verify(tokens.access_token, process.env.JWT_SECRET);
  assert.equal(decoded.sub, user.id);
  assert.equal(decoded.type, 'patient');
  assert.equal(tokens.expires_in, 900);
  assert.equal(RefreshSession._rows.length, 1);
  assert.equal(RefreshSession._rows[0].token_hash, hashToken(tokens.refresh_token));
  assert.notEqual(RefreshSession._rows[0].token_hash, tokens.refresh_token);
  assert.equal(await isSessionActive(decoded.sid, user.id, 'patient'), true);
});

test('refresh rotates token and invalidates the previous token', async () => {
  const first = await createSession(user);
  const second = await rotateRefreshToken(first.refresh_token);
  assert.ok(second);
  assert.notEqual(second.refresh_token, first.refresh_token);
  assert.equal(await rotateRefreshToken(first.refresh_token), null);
  const decoded = jwt.verify(second.access_token, process.env.JWT_SECRET);
  assert.equal(await isSessionActive(decoded.sid, user.id, 'patient'), false);
});

test('reusing a consumed refresh token revokes the entire token family', async () => {
  const first = await createSession(user);
  const second = await rotateRefreshToken(first.refresh_token);
  assert.ok(second);
  assert.equal(await rotateRefreshToken(first.refresh_token), null);
  const decoded = jwt.verify(second.access_token, process.env.JWT_SECRET);
  assert.equal(await isSessionActive(decoded.sid, user.id, 'patient'), false);
});

test('session family has a fixed expiry that refresh cannot extend', async () => {
  const first = await createSession(user);
  const originalExpiry = RefreshSession._rows[0].family_expires_at.getTime();
  const second = await rotateRefreshToken(first.refresh_token);
  assert.ok(second);
  assert.equal(RefreshSession._rows[1].family_expires_at.getTime(), originalExpiry);

  RefreshSession._rows[1].family_expires_at = new Date(Date.now() - 1000);
  const decoded = jwt.verify(second.access_token, process.env.JWT_SECRET);
  assert.equal(await isSessionActive(decoded.sid, user.id, 'patient'), false);
  assert.equal(await rotateRefreshToken(second.refresh_token), null);
});

test('logout revokes active session and access token session check fails', async () => {
  const tokens = await createSession(user);
  const decoded = jwt.verify(tokens.access_token, process.env.JWT_SECRET);
  assert.equal(await revokeRefreshToken(tokens.refresh_token), true);
  assert.equal(await isSessionActive(decoded.sid, user.id, 'patient'), false);
});
