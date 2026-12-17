require('dotenv').config();
const { sequelize } = require('../models');
const { verifyAccessAuditChain } = require('../services/accessAuditService');

async function main() {
  try {
    await sequelize.authenticate();
    await sequelize.sync({ alter: false, logging: false });
    const result = await verifyAccessAuditChain();
    console.log(JSON.stringify(result));
    if (!result.valid) process.exitCode = 1;
  } catch (error) {
    console.error('Audit chain verification failed');
    process.exitCode = 1;
  } finally {
    await sequelize.close();
  }
}

main();
