require('./modelMocks');
const test = require('node:test');
const assert = require('node:assert/strict');
const { AccessAuditLog } = require('../models');
const {
  appendAccessAuditEvent,
  verifyAccessAuditChain,
  calculateEventHash,
  GENESIS_HASH
} = require('../services/accessAuditService');

test('audit events form a verifiable hash chain without clinical content', async () => {
  AccessAuditLog._rows.length = 0;
  const first = await appendAccessAuditEvent({
    event_type: 'CONSENT_APPROVED',
    actor_id: '11111111-1111-4111-8111-111111111111',
    actor_type: 'patient',
    patient_id: '11111111-1111-4111-8111-111111111111',
    resource_type: 'access_request',
    resource_id: '22222222-2222-4222-8222-222222222222',
    outcome: 'success'
  });
  const second = await appendAccessAuditEvent({
    event_type: 'RECORD_READ',
    actor_id: '33333333-3333-4333-8333-333333333333',
    actor_type: 'doctor',
    patient_id: '11111111-1111-4111-8111-111111111111',
    resource_type: 'timeline',
    resource_id: '44444444-4444-4444-8444-444444444444',
    outcome: 'success'
  });

  assert.equal(first.previous_hash, GENESIS_HASH);
  assert.equal(second.previous_hash, first.event_hash);
  assert.equal((await verifyAccessAuditChain()).valid, true);
  assert.equal(JSON.stringify(AccessAuditLog._rows).includes('diagnosis'), false);
});

test('audit verification detects event tampering and chain reordering', async () => {
  AccessAuditLog._rows.length = 0;
  await appendAccessAuditEvent({
    event_type: 'RECORD_READ',
    actor_id: '33333333-3333-4333-8333-333333333333',
    actor_type: 'doctor',
    patient_id: '11111111-1111-4111-8111-111111111111',
    outcome: 'success'
  });
  await appendAccessAuditEvent({
    event_type: 'RECORD_READ',
    actor_id: '33333333-3333-4333-8333-333333333333',
    actor_type: 'doctor',
    patient_id: '11111111-1111-4111-8111-111111111111',
    outcome: 'success'
  });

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
  await Promise.all(Array.from({ length: 12 }, (_, index) => appendAccessAuditEvent({
    event_type: 'RECORD_READ',
    actor_id: '33333333-3333-4333-8333-333333333333',
    actor_type: 'doctor',
    patient_id: '11111111-1111-4111-8111-111111111111',
    resource_id: '44444444-4444-4444-8444-444444444444',
    outcome: 'success'
  })));
  assert.equal(AccessAuditLog._rows.length, 12);
  assert.equal((await verifyAccessAuditChain()).valid, true);
});
