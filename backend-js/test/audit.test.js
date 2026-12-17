require('./modelMocks');
const test = require('node:test');
const assert = require('node:assert/strict');
const { Transaction } = require('sequelize');
const { AccessAuditLog, sequelize } = require('../models');
const {
  appendAccessAuditEvent,
  verifyAccessAuditChain,
  GENESIS_HASH
} = require('../services/accessAuditService');

function sampleEvent() {
  return {
    event_type: 'RECORD_READ',
    actor_id: '33333333-3333-4333-8333-333333333333',
    actor_type: 'doctor',
    patient_id: '11111111-1111-4111-8111-111111111111',
    resource_type: 'timeline',
    resource_id: '44444444-4444-4444-8444-444444444444',
    outcome: 'success'
  };
}

test('audit events form a verifiable hash chain without clinical content', async () => {
  AccessAuditLog._rows.length = 0;
  const first = await appendAccessAuditEvent({ ...sampleEvent(), event_type: 'CONSENT_APPROVED' });
  const second = await appendAccessAuditEvent(sampleEvent());

  assert.equal(first.previous_hash, GENESIS_HASH);
  assert.equal(second.previous_hash, first.event_hash);
  assert.equal((await verifyAccessAuditChain()).valid, true);
  assert.equal(JSON.stringify(AccessAuditLog._rows).includes('diagnosis'), false);
});

test('audit verification detects event tampering and chain reordering', async () => {
  AccessAuditLog._rows.length = 0;
  await appendAccessAuditEvent(sampleEvent());
  await appendAccessAuditEvent(sampleEvent());

  const original = AccessAuditLog._rows[0].event_type;
  AccessAuditLog._rows[0].event_type = 'CONSENT_REVOKED';
  assert.equal((await verifyAccessAuditChain()).valid, false);
  AccessAuditLog._rows[0].event_type = original;

  const reordered = [...AccessAuditLog._rows];
  AccessAuditLog._rows.reverse();
  assert.equal((await verifyAccessAuditChain()).valid, false);
  AccessAuditLog._rows.splice(0, AccessAuditLog._rows.length, ...reordered);
});

test('concurrent appends are serialized into one chain', async () => {
  AccessAuditLog._rows.length = 0;
  await Promise.all(Array.from({ length: 12 }, () => appendAccessAuditEvent(sampleEvent())));
  assert.equal(AccessAuditLog._rows.length, 12);
  assert.equal((await verifyAccessAuditChain()).valid, true);
});

test('SQLite append requests an IMMEDIATE database transaction', async () => {
  AccessAuditLog._rows.length = 0;
  sequelize._setDialect('sqlite');
  sequelize._transactionOptions.length = 0;
  await appendAccessAuditEvent(sampleEvent());
  assert.equal(sequelize._transactionOptions.at(-1).type, Transaction.TYPES.IMMEDIATE);
});

test('PostgreSQL append takes a database-level writer lock', async () => {
  AccessAuditLog._rows.length = 0;
  sequelize._setDialect('postgres');
  sequelize._queries.length = 0;
  try {
    await appendAccessAuditEvent(sampleEvent());
    assert.equal(sequelize._queries[0], 'LOCK TABLE "access_audit_logs" IN EXCLUSIVE MODE');
  } finally {
    sequelize._setDialect('sqlite');
  }
});
