const crypto = require('node:crypto');
const { AccessAuditLog } = require('../models');
const { GENESIS_HASH } = require('./accessAuditService');

function getCheckpointKey() {
  const key = process.env.AUDIT_CHECKPOINT_KEY;
  if (!key || !/^[a-fA-F0-9]{64}$/.test(key)) {
    throw new Error('AUDIT_CHECKPOINT_KEY must be a separate 32-byte hexadecimal secret');
  }
  return Buffer.from(key, 'hex');
}

function checkpointPayload(checkpoint) {
  return JSON.stringify({
    version: checkpoint.version,
    last_event_id: checkpoint.last_event_id,
    event_hash: checkpoint.event_hash,
    created_at: checkpoint.created_at
  });
}

function signCheckpoint(checkpoint, key = getCheckpointKey()) {
  return crypto.createHmac('sha256', key).update(checkpointPayload(checkpoint)).digest('hex');
}

async function createAuditCheckpoint() {
  const latest = await AccessAuditLog.findOne({
    order: [['id', 'DESC']],
    attributes: ['id', 'event_hash']
  });
  const checkpoint = {
    version: 1,
    last_event_id: latest ? latest.id : 0,
    event_hash: latest ? latest.event_hash : GENESIS_HASH,
    created_at: new Date().toISOString()
  };
  return { ...checkpoint, signature: signCheckpoint(checkpoint) };
}

async function verifyAuditCheckpoint(checkpoint) {
  if (!checkpoint || checkpoint.version !== 1 ||
      !Number.isSafeInteger(checkpoint.last_event_id) || checkpoint.last_event_id < 0 ||
      typeof checkpoint.event_hash !== 'string' || !/^[a-f0-9]{64}$/i.test(checkpoint.event_hash) ||
      typeof checkpoint.created_at !== 'string' ||
      typeof checkpoint.signature !== 'string' || !/^[a-f0-9]{64}$/i.test(checkpoint.signature)) {
    return { valid: false, reason: 'invalid_checkpoint_format' };
  }

  const expected = signCheckpoint(checkpoint);
  const suppliedBuffer = Buffer.from(checkpoint.signature, 'hex');
  const expectedBuffer = Buffer.from(expected, 'hex');
  if (suppliedBuffer.length !== expectedBuffer.length ||
      !crypto.timingSafeEqual(suppliedBuffer, expectedBuffer)) {
    return { valid: false, reason: 'checkpoint_signature_invalid' };
  }

  if (checkpoint.last_event_id === 0) {
    return checkpoint.event_hash === GENESIS_HASH
      ? { valid: true, anchored_event_id: 0 }
      : { valid: false, reason: 'checkpoint_genesis_mismatch' };
  }

  const anchoredEvent = await AccessAuditLog.findByPk(checkpoint.last_event_id, {
    attributes: ['event_hash']
  });
  if (!anchoredEvent) return { valid: false, reason: 'anchored_event_missing' };
  if (anchoredEvent.event_hash !== checkpoint.event_hash) {
    return { valid: false, reason: 'anchored_hash_mismatch' };
  }
  return { valid: true, anchored_event_id: checkpoint.last_event_id };
}

module.exports = { createAuditCheckpoint, verifyAuditCheckpoint };
