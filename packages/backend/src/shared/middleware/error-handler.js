const { ZodError } = require('zod');
const { fail } = require('../utils/response-envelope');
const { logger } = require('../utils/logger');

/**
 * Global Express error handler.
 * - ZodError → 400 with per-field validation messages.
 * - Generic errors → 500 with generic client message; details logged server-side.
 * @param {Error} err - The error object
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} _next
 */
const errorHandler = (err, req, res, _next) => {
  const requestId = req.correlationId || 'unknown';

  if (err instanceof ZodError) {
    const fields = {};
    for (const issue of err.issues) {
      const path = issue.path.join('.');
      fields[path] = issue.message;
    }
    return res.status(400).json(fail('Error de validación', requestId, fields));
  }

  logger.error('Unhandled error', {
    correlationId: requestId,
    error: err.message,
    stack: err.stack
  });

  return res.status(500).json(fail('Error interno del servidor', requestId));
};

module.exports = { errorHandler };
