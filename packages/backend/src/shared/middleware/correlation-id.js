const { v4: uuidv4 } = require('uuid');

/**
 * Express middleware that ensures every request has a correlation ID.
 * Reads from X-Correlation-ID header or generates a new UUID v4.
 * Sets the ID on req.correlationId and the response header.
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {import('express').NextFunction} next
 */
const correlationId = (req, res, next) => {
  const id = req.headers['x-correlation-id'] || uuidv4();
  req.correlationId = id;
  res.setHeader('X-Correlation-ID', id);
  next();
};

module.exports = { correlationId };
