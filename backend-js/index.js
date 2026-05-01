require('dotenv').config();
const express = require('express');
const cors = require('cors');

// Global error handlers to diagnose why the process might exit
process.on('uncaughtException', (err) => {
  console.error('FATAL ERROR: Uncaught Exception:', err.message);
  console.error(err.stack);
  process.exit(1);
});

process.on('unhandledRejection', (reason, promise) => {
  console.error('FATAL ERROR: Unhandled Rejection at:', promise, 'reason:', reason);
  process.exit(1);
});

console.log('Loading dependencies...');
let sequelize, Doctor, Patient, ClinicalEntry, TimelineEntry;
try {
  const models = require('./models');
  sequelize = models.sequelize;
  Doctor = models.Doctor;
  Patient = models.Patient;
  ClinicalEntry = models.ClinicalEntry;
  TimelineEntry = models.TimelineEntry;
  console.log('✓ Core models loaded');
} catch (err) {
  console.error('Error loading models:', err.message);
  process.exit(1);
}

const app = express();
const allowedOrigins = process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : '*';
app.use(cors({ origin: allowedOrigins }));
app.use(express.json());

// ============================================================================
// MVP NOTE:
// This backend implementation is currently an MVP (Minimum Viable Product).
// It lacks production-grade security measures. Before deploying to production,
// the following enhancements MUST be implemented:
// 1. Strict Input Validation (e.g., Joi or express-validator)
// 2. Rate Limiting (e.g., express-rate-limit) to prevent brute-force attacks
// 3. Helmet.js for setting secure HTTP headers
// 4. Production-ready database configurations (e.g., connection pooling)
// ============================================================================


// Global Request Logger to help debug frontend connectivity
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

console.log('Loading routers...');
try {
  app.use('/api/auth', require('./routers/auth'));
  app.use('/api/patients', require('./routers/patients'));
  app.use('/api/access', require('./routers/access'));
  app.use('/api/search', require('./routers/search'));
  app.use('/api/ai', require('./routers/ai'));
  app.use('/api/ocr', require('./routers/ocr'));
  app.use('/api/records', require('./routers/records'));
  app.use('/api/qr', require('./routers/qr'));
  app.use('/api/citizens', require('./routers/citizens'));
  console.log('✓ All routers loaded');
} catch (err) {
  console.error('Error loading routers:', err.message);
  process.exit(1);
}

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'HealthGrid API', version: '1.0', timestamp: new Date().toISOString() });
});

async function initDB() {
  try {
    console.log('Initializing database...');
    // IMPORTANT: No seeding logic here, only schema sync. 
    // Alter: true keeps existing data but updates the schema.
    await sequelize.sync({ alter: false, logging: console.log });
    console.log('✓ Database synchronized');
  } catch (err) {
    console.error('Database sync error:', err.message);
    throw err;
  }
}

const PORT = process.env.PORT || 8000;

async function startServer() {
  try {
    await initDB();

    const server = app.listen(PORT, () => {
      console.log(`✓ Node.js server running on port ${PORT}`);
      console.log('Press Ctrl+C to stop the server.');
    });

    server.on('error', (err) => {
      if (err.code === 'EADDRINUSE') {
        console.error(`Error: Port ${PORT} is already in use.`);
      } else {
        console.error('Server error:', err.message);
      }
      process.exit(1);
    });

    // Keep process alive and handle graceful shutdown
    const shutdown = () => {
      console.log('\nShutting down server...');
      server.close(() => {
        console.log('HTTP server closed.');
        sequelize.close().then(() => {
          console.log('Database connection closed.');
          process.exit(0);
        });
      });
    };

    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);

  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
}

// Start the server and ensure the promise is handled
startServer().catch(err => {
  console.error('Error in startup sequence:', err);
  process.exit(1);
});

