const path = require('node:path');
const { Sequelize } = require('sequelize');

function createDatabaseConnection(env = process.env) {
  const databaseUrl = (env.DATABASE_URL || '').trim();
  const isProduction = env.NODE_ENV === 'production';

  if (!databaseUrl) {
    if (isProduction) throw new Error('DATABASE_URL is required in production; SQLite is for local development only');
    return new Sequelize({
      dialect: 'sqlite',
      storage: path.resolve(__dirname, '..', env.SQLITE_STORAGE || 'healthgrid.sqlite'),
      logging: false,
      pool: { max: 1, min: 0, acquire: 30000, idle: 10000 }
    });
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(databaseUrl);
  } catch {
    throw new Error('DATABASE_URL must be a valid PostgreSQL connection URL');
  }
  if (!['postgres:', 'postgresql:'].includes(parsedUrl.protocol)) {
    throw new Error('DATABASE_URL must use the PostgreSQL protocol');
  }

  const sslEnabled = env.DATABASE_SSL === undefined
    ? isProduction
    : env.DATABASE_SSL === 'true';
  if (isProduction && !sslEnabled) {
    throw new Error('DATABASE_SSL=true is required in production');
  }

  return new Sequelize(databaseUrl, {
    dialect: 'postgres',
    logging: false,
    dialectOptions: sslEnabled ? { ssl: { require: true, rejectUnauthorized: true } } : {},
    pool: { max: 10, min: 1, acquire: 30000, idle: 10000 }
  });
}

module.exports = { createDatabaseConnection };
