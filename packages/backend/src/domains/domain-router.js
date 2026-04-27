const { Router } = require('express');
const domainService = require('./domain-service');
const { success, fail } = require('../shared/utils/response-envelope');

const router = Router();

/**
 * GET / — List all audited domains.
 */
router.get('/', async (req, res, next) => {
  try {
    const domains = await domainService.getDomains();
    return res.status(200).json(success(domains, req.correlationId));
  } catch (error) {
    next(error);
  }
});

/**
 * GET /:domain/executions — List paginated executions for a domain.
 * The :domain param is URL-decoded automatically by Express.
 */
router.get('/:domain/executions', async (req, res, next) => {
  try {
    const domain = decodeURIComponent(req.params.domain);
    const limit = parseInt(req.query.limit, 10) || 20;
    const offset = parseInt(req.query.offset, 10) || 0;

    const { rows, total } = await domainService.getDomainExecutions(domain, { limit, offset });

    return res.status(200).json({
      ...success(rows, req.correlationId),
      meta: {
        ...success(rows, req.correlationId).meta,
        total,
        limit,
        offset
      }
    });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /:domain/dashboard — Get aggregated dashboard data for a domain.
 */
router.get('/:domain/dashboard', async (req, res, next) => {
  try {
    const domain = decodeURIComponent(req.params.domain);
    const dashboardData = await domainService.getDashboardData(domain);
    return res.status(200).json(success(dashboardData, req.correlationId));
  } catch (error) {
    next(error);
  }
});

module.exports = router;
