require('./modelMocks');
const test = require('node:test');
const assert = require('node:assert/strict');
const { AccessAuditLog } = require('../models');
const { appendAccessAuditEvent } = require('../services/accessAuditService');
const { createAuditCheckpoint, verifyAuditCheckpoint } = require('../services/auditCheckpointService');

const checkpointKey = 'abcdef0123456789abcdef0123456789abcdef0123456789abcdef0123456789';

test('signed audit checkpoint detects tampering and deletion of anchored history', async () => {
  process.env.AUDIT_CHECKPOINT_KEY = checkpointKey;
  AccessAuditLog._rows.length = 0;
  await appendAccessAuditEvent({
    event_type: 'RECORD_READ',
    actor_id: '33333333-3333-4333-8333-333333333333',
    actor_type: 'doctor',
    outcome: 'success'
  });
  const checkpoint = await createAuditCheckpoint();
  assert.equal((await verifyAuditCheckpoint(checkpoint)).valid, true);

  const tampered = { ...checkpoint, event_hash: 'f'.repeat(64) };
  assert.equal((await verifyAuditCheckpoint(tampered)).reason, 'checkpoint_signature_invalid');

  AccessAuditLog._rows.length = 0;
  assert.equal((await verifyAuditCheckpoint(checkpoint)).reason, 'anchored_event_missing');
});
