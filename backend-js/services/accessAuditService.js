const crypto = require('crypto');
const { AccessAuditLog } = require('../models');

const GENESIS_HASH = '0'.repeat(64);
let appendQueue = Promise.resolve();

function canonicalEvent(event) {
  return JSON.stringify({
    event_type: event.event_type,
    actor_id: event.actor_id,
    actor_type: event.actor_type,
    patient_id: event.patient_id || null,
    resource_type: event.resource_type || null,
    resource_id: event.resource_id || null,
    outcome: event.outcome,
    occurred_at: event.occurred_at
  });
}

function calculateEventHash(event, previousHash) {
  return crypto.createHash('sha256')
    .update(previousHash + ':' + canonicalEvent(event))
    .digest('hex');
}

async function appendOne(event) {
  const normalized = {
    event_type: event.event_type,
    actor_id: event.actor_id,
    actor_type: event.actor_type,
    patient_id: event.patient_id || null,
    resource_type: event.resource_type || null,
    resource_id: event.resource_id || null,
    outcome: event.outcome,
    occurred_at: new Date().toISOString()
  };

  const previous = await AccessAuditLog.findOne({
    order: [['id', 'DESC']],
    attributes: ['event_hash']
  });
  const previousHash = previous ? previous.event_hash : GENESIS_HASH;
  const eventHash = calculateEventHash(normalized, previousHash);

  return AccessAuditLog.create({
    ...normalized,
    previous_hash: previousHash,
    event_hash: eventHash
  });
}

// Serialize appends in this Node process so concurrent requests cannot fork the chain.
function appendAccessAuditEvent(event) {
  const operation = appendQueue.then(() => appendOne(event));
  appendQueue = operation.catch(() => {});
  return operation;
}

async function verifyAccessAuditChain() {
  const events = await AccessAuditLog.findAll({
    order: [['id', 'ASC']],
    attributes: [
      'event_type', 'actor_id', 'actor_type', 'patient_id',
      'resource_type', 'resource_id', 'outcome', 'occurred_at',
      'previous_hash', 'event_hash'
    ]
  });

  let expectedPrevious = GENESIS_HASH;
  for (let index = 0; index < events.length; index += 1) {
    const row = events[index];
    const event = typeof row.get === 'function' ? row.get({ plain: true }) : row;
    if (event.previous_hash !== expectedPrevious) return { valid: false, checked: index };
    if (calculateEventHash(event, expectedPrevious) !== event.event_hash) {
      return { valid: false, checked: index };
    }
    expectedPrevious = event.event_hash;
  }
  return { valid: true, checked: events.length };
}

module.exports = { appendAccessAuditEvent, verifyAccessAuditChain, calculateEventHash, GENESIS_HASH };
