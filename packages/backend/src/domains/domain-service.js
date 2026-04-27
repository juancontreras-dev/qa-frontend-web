const domainRepository = require('./domain-repository');

/**
 * Get all audited domains.
 * @returns {Promise<Array<Object>>} List of domain records
 */
const getDomains = async () => {
  return domainRepository.findAll();
};

/**
 * Get paginated executions for a specific domain.
 * @param {string} baseDomain - The base domain string
 * @param {Object} pagination - Pagination params
 * @param {number} pagination.limit
 * @param {number} pagination.offset
 * @returns {Promise<{ rows: Array<Object>, total: number }>}
 */
const getDomainExecutions = async (baseDomain, pagination) => {
  return domainRepository.getExecutionsByDomain(baseDomain, pagination);
};

/**
 * Calculate trend direction from a score delta.
 * @param {number} delta - Score difference (current - previous)
 * @returns {'improvement'|'regression'|'stable'} Trend direction
 */
const calculateTrend = (delta) => {
  if (delta > 0) return 'improvement';
  if (delta < 0) return 'regression';
  return 'stable';
};

/**
 * Get full dashboard data for a domain, including computed trend.
 * @param {string} baseDomain - The base domain string
 * @returns {Promise<Object>} Dashboard data with trend calculations
 */
const getDashboardData = async (baseDomain) => {
  const data = await domainRepository.getDashboardData(baseDomain);

  if (data.scoreComparison && data.scoreComparison.previous) {
    const delta = parseFloat(
      (data.scoreComparison.current.globalScore - data.scoreComparison.previous.globalScore).toFixed(1)
    );
    data.scoreComparison.delta = delta;
    data.scoreComparison.trend = calculateTrend(delta);
  } else if (data.scoreComparison) {
    data.scoreComparison.delta = 0;
    data.scoreComparison.trend = 'stable';
  }

  return {
    baseDomain,
    ...data
  };
};

module.exports = { getDomains, getDomainExecutions, getDashboardData, calculateTrend };
