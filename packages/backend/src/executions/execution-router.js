const { Router } = require('express');
const { validate } = require('../shared/middleware/validate');
const { createExecutionSchema } = require('./execution-schemas');
const executionService = require('./execution-service');
const { success, fail } = require('../shared/utils/response-envelope');

const router = Router();

/**
 * POST / — Create a new audit execution.
 * Validates request body with Zod, creates execution, returns 201.
 */
router.post('/', validate(createExecutionSchema), async (req, res, next) => {
  try {
    const execution = await executionService.startExecution(req.body);
    return res.status(201).json(success(execution, req.correlationId));
  } catch (error) {
    next(error);
  }
});

/**
 * GET /:id — Get execution status and results.
 * Returns 200 with execution data or 404 if not found.
 */
router.get('/:id', async (req, res, next) => {
  try {
    const execution = await executionService.getExecution(req.params.id);
    if (!execution) {
      return res.status(404).json(fail('Ejecución no encontrada', req.correlationId));
    }
    return res.status(200).json(success(execution, req.correlationId));
  } catch (error) {
    next(error);
  }
});

module.exports = router;
