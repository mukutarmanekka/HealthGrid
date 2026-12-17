const { createDatabaseConnection } = require('./services/databaseConfig');

const sequelize = createDatabaseConnection();

module.exports = sequelize;
