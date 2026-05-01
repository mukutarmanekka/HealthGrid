const { Sequelize } = require('sequelize');

// ============================================================================
// SECURITY LAYER 4: Production-ready database with connection pooling
// Pool configuration prevents connection exhaustion under load.
// ============================================================================
const sequelize = new Sequelize({
  dialect: 'sqlite',
  storage: './healthgrid.sqlite',
  logging: false,
  pool: {
    max: 10,       // Maximum number of connections in pool
    min: 2,        // Minimum number of connections in pool
    acquire: 30000, // Max time (ms) to acquire a connection before throwing error
    idle: 10000     // Max time (ms) a connection can be idle before being released
  }
});

module.exports = sequelize;
