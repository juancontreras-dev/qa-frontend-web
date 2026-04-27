/**
 * Create an Express middleware that validates req.body against a Zod schema.
 * On validation failure, passes the ZodError to next() for the error handler.
 * @param {import('zod').ZodSchema} schema - Zod schema to validate against
 * @returns {import('express').RequestHandler}
 */
const validate = (schema) => (req, _res, next) => {
  try {
    req.body = schema.parse(req.body);
    next();
  } catch (error) {
    next(error);
  }
};

module.exports = { validate };
