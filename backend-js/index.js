require('dotenv').config();

const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const models = require('./models');
const encryptionService = require('./services/encryptionService');

const app = express();
const allowedOrigins = (process.env.ALLOWED_ORIGINS || '')
  .split(',')
  .map(origin => origin.trim())
  .filter(Boolean);

app.use(helmet());
app.use(cors({ origin: allowedOrigins.length ? allowedOrigins : false }));
app.use(express.json({ limit: '1mb' }));
app.use(rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: 'draft-8',
  legacyHeaders: false
}));

// Do not log query strings, request bodies, identifiers, or clinical data.
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.path}`);
  next();
});

app.use('/api/auth', require('./routers/auth'));
app.use('/api/patients', require('./routers/patients'));
app.use('/api/access', require('./routers/access'));
app.use('/api/search', require('./routers/search'));
app.use('/api/ai', require('./routers/ai'));
app.use('/api/ocr', require('./routers/ocr'));
app.use('/api/records', require('./routers/records'));
app.use('/api/qr', require('./routers/qr'));
app.use('/api/citizens', require('./routers/citizens'));

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'HealthGrid API',
    version: '1.0',
    timestamp: new Date().toISOString()
  });
});

async function startServer() {
  encryptionService.validateKey();
  await models.sequelize.sync({ alter: false, logging: false });
  const port = process.env.PORT || 8000;
  const server = app.listen(port, () => {
    console.log(`HealthGrid API listening on port ${port}`);
  });

  const shutdown = async () => {
    server.close(async () => {
      await models.sequelize.close();
      process.exit(0);
    });
  };
  process.once('SIGINT', shutdown);
  process.once('SIGTERM', shutdown);
}

if (require.main === module) {
  startServer().catch(error => {
    console.error('HealthGrid startup failed:', error.message);
    process.exit(1);
  });
}

module.exports = app;
