const crypto = require('crypto');
const { Transaction } = require('sequelize');
const { AccessAuditLog, sequelize } = require('../models');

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
  const dialect = sequelize.getDialect();
  if (!['sqlite', 'postgres'].includes(dialect)) {
    throw new Error(`Audit-chain locking is not configured for the ${dialect} dialect`);
  }

  const transactionOptions = dialect === 'sqlite'
    ? { type: Transaction.TYPES.IMMEDIATE }
    : {};

  return sequelize.transaction(transactionOptions, async transaction => {
    // SQLite's IMMEDIATE transaction reserves the write lock before reading.
    // PostgreSQL's table lock serializes writers across application instances
    // while allowing ordinary SELECT queries to continue.
    if (dialect === 'postgres') {
      await sequelize.query('LOCK TABLE "access_audit_logs" IN EXCLUSIVE MODE', { transaction });
    }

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
      attributes: ['event_hash'],
      transaction
    });
    const previousHash = previous ? previous.event_hash : GENESIS_HASH;
    const eventHash = calculateEventHash(normalized, previousHash);

    return AccessAuditLog.create({
      ...normalized,
      previous_hash: previousHash,
      event_hash: eventHash
    }, { transaction });
  });
}

// The queue reduces lock contention in one process. The database transaction
// is the correctness boundary when more than one process writes to the ledger.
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
