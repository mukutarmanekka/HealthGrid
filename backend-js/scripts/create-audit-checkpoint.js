require('dotenv').config({ quiet: true });
const fs = require('node:fs');
const path = require('node:path');
const { sequelize } = require('../models');
const { createAuditCheckpoint } = require('../services/auditCheckpointService');

async function main() {
  try {
    await sequelize.authenticate();
    const checkpoint = await createAuditCheckpoint();
    const outputIndex = process.argv.indexOf('--output');
    if (outputIndex !== -1) {
      const outputPath = process.argv[outputIndex + 1];
      if (!outputPath || outputPath.startsWith('--')) throw new Error('Provide a path after --output');
      fs.writeFileSync(path.resolve(outputPath), `${JSON.stringify(checkpoint, null, 2)}\n`, { encoding: 'utf8', flag: 'wx' });
      console.log(`Audit checkpoint written to ${path.resolve(outputPath)}`);
    } else {
      process.stdout.write(`${JSON.stringify(checkpoint, null, 2)}\n`);
    }
  } catch (error) {
    console.error('Audit checkpoint creation failed:', error.message);
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

main();