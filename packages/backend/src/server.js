require('dotenv').config();
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const { correlationId } = require('./shared/middleware/correlation-id');
const { errorHandler } = require('./shared/middleware/error-handler');
const executionRouter = require('./executions/execution-router');
const domainRouter = require('./domains/domain-router');
const { logger } = require('./shared/utils/logger');
const { pool } = require('./shared/database/pool');

const app = express();
const PORT = parseInt(process.env.PORT, 10) || 4000;

// Global middleware
app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '1mb' }));
app.use(correlationId);

// Health check
app.get('/api/v1/health', (_req, res) => {
  res.status(200).json({ status: 'ok', timestamp: new Date().toISOString() });
});

// API routes
app.use('/api/v1/executions', executionRouter);
app.use('/api/v1/domains', domainRouter);

// Global error handler (must be last)
app.use(errorHandler);

let server;

/**
 * Start the Express server.
 * @returns {Promise<import('http').Server>}
 */
const startServer = () => {
  return new Promise((resolve) => {
    server = app.listen(PORT, () => {
      logger.info('Server started', { port: PORT });
      resolve(server);
    });
  });
};

/**
 * Gracefully stop the server and close the database pool.
 * @returns {Promise<void>}
 */
const stopServer = async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await pool.end();
  logger.info('Server stopped');
};

// Start server if run directly
if (require.main === module) {
  startServer().catch((error) => {
    logger.error('Failed to start server', { error: error.message });
    process.exit(1);
  });

  // Graceful shutdown
  process.on('SIGTERM', async () => {
    logger.info('SIGTERM received, shutting down gracefully');
    await stopServer();
    process.exit(0);
  });

  process.on('SIGINT', async () => {
    logger.info('SIGINT received, shutting down gracefully');
    await stopServer();
    process.exit(0);
  });
}

module.exports = { app, startServer, stopServer };
