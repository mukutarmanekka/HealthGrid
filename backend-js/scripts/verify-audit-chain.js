require('dotenv').config({ quiet: true });
const fs = require('node:fs');
const path = require('node:path');
const { sequelize } = require('../models');
const { verifyAccessAuditChain } = require('../services/accessAuditService');
const { verifyAuditCheckpoint } = require('../services/auditCheckpointService');

async function main() {
  try {
    await sequelize.authenticate();
    const chainResult = await verifyAccessAuditChain();
    if (!chainResult.valid) {
      console.log(JSON.stringify({ ...chainResult, checkpoint: 'not_checked' }));
      process.exitCode = 1;
      return;
    }

    const checkpointIndex = process.argv.indexOf('--checkpoint');
    if (checkpointIndex === -1) {
      console.log(JSON.stringify(chainResult));
      return;
    }
    const checkpointPath = process.argv[checkpointIndex + 1];
    if (!checkpointPath || checkpointPath.startsWith('--')) {
      throw new Error('Provide a path after --checkpoint');
    }
    const checkpoint = JSON.parse(fs.readFileSync(path.resolve(checkpointPath), 'utf8'));
    const checkpointResult = await verifyAuditCheckpoint(checkpoint);
    console.log(JSON.stringify({ ...chainResult, checkpoint: checkpointResult }));
    if (!checkpointResult.valid) process.exitCode = 1;
  } catch (error) {
    console.error('Audit chain verification failed:', error.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

main();
