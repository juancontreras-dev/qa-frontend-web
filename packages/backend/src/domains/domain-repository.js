const { query } = require('../shared/database/pool');
const { withRetry } = require('../shared/database/retry');

/**
 * Find all audited domains ordered by last_seen descending.
 * @returns {Promise<Array<Object>>} List of domain records in camelCase
 */
const findAll = async () => {
  return withRetry(async () => {
    const result = await query(
      `SELECT base_domain, first_seen, last_seen, execution_count
       FROM domains ORDER BY last_seen DESC`
    );
    return result.rows.map(formatDomain);
  });
};

/**
 * Find a single domain by its base_domain key.
 * @param {string} baseDomain - The base domain string
 * @returns {Promise<Object|null>} Domain record or null
 */
const findByDomain = async (baseDomain) => {
  return withRetry(async () => {
    const result = await query(
      `SELECT base_domain, first_seen, last_seen, execution_count
       FROM domains WHERE base_domain = $1`,
      [baseDomain]
    );
    return result.rows.length > 0 ? formatDomain(result.rows[0]) : null;
  });
};

/**
 * Get paginated executions for a specific domain.
 * @param {string} baseDomain - The base domain string
 * @param {Object} [pagination]
 * @param {number} [pagination.limit=20] - Max results
 * @param {number} [pagination.offset=0] - Offset for pagination
 * @returns {Promise<{ rows: Array<Object>, total: number }>}
 */
const getExecutionsByDomain = async (baseDomain, { limit = 20, offset = 0 } = {}) => {
  return withRetry(async () => {
    const countResult = await query(
      `SELECT COUNT(*) AS total FROM executions WHERE base_domain = $1`,
      [baseDomain]
    );
    const total = parseInt(countResult.rows[0].total, 10);

    const result = await query(
      `SELECT e.id, e.target_url, e.status, e.agents_requested, e.global_score,
              e.created_at,
              (SELECT COUNT(*) FROM findings f
               JOIN agent_results ar ON f.agent_result_id = ar.id
               WHERE ar.execution_id = e.id) AS total_findings
       FROM executions e
       WHERE e.base_domain = $1
       ORDER BY e.created_at DESC
       LIMIT $2 OFFSET $3`,
      [baseDomain, limit, offset]
    );

    const rows = result.rows.map((row) => ({
      id: row.id,
      targetUrl: row.target_url,
      status: row.status,
      agentsRequested: row.agents_requested,
      globalScore: row.global_score ? parseFloat(row.global_score) : null,
      totalFindings: parseInt(row.total_findings, 10),
      createdAt: row.created_at
    }));

    return { rows, total };
  });
};

/**
 * Get aggregated dashboard data for a domain.
 * Runs 5 parallel queries: scoreEvolution, keyMetrics, issueTrends, scoreComparison, latestAgentScores.
 * @param {string} baseDomain - The base domain string
 * @returns {Promise<Object>} Dashboard data object
 */
const getDashboardData = async (baseDomain) => {
  return withRetry(async () => {
    const [
      scoreEvolutionResult,
      keyMetricsResult,
      issueTrendsResult,
      scoreComparisonResult,
      latestAgentScoresResult
    ] = await Promise.all([
      // 1. Score evolution over time
      query(
        `SELECT created_at::date AS date, global_score
         FROM executions
         WHERE base_domain = $1 AND status = 'completed' AND global_score IS NOT NULL
         ORDER BY created_at ASC`,
        [baseDomain]
      ),
      // 2. Key metrics
      query(
        `SELECT
           AVG(global_score) AS average_score,
           MAX(global_score) AS best_score,
           MIN(global_score) AS worst_score,
           COUNT(*) AS total_executions
         FROM executions
         WHERE base_domain = $1 AND status = 'completed'`,
        [baseDomain]
      ),
      // 3. Issue trends (last 5 executions)
      query(
        `SELECT e.created_at::date AS date,
           COALESCE(SUM(CASE WHEN f.severity = 'critical' THEN 1 ELSE 0 END), 0) AS critical,
           COALESCE(SUM(CASE WHEN f.severity = 'high' THEN 1 ELSE 0 END), 0) AS high,
           COALESCE(SUM(CASE WHEN f.severity = 'medium' THEN 1 ELSE 0 END), 0) AS medium,
           COALESCE(SUM(CASE WHEN f.severity = 'low' THEN 1 ELSE 0 END), 0) AS low,
           COALESCE(SUM(CASE WHEN f.severity = 'informative' THEN 1 ELSE 0 END), 0) AS informative
         FROM executions e
         LEFT JOIN agent_results ar ON ar.execution_id = e.id
         LEFT JOIN findings f ON f.agent_result_id = ar.id
         WHERE e.base_domain = $1 AND e.status = 'completed'
         GROUP BY e.id, e.created_at
         ORDER BY e.created_at DESC
         LIMIT 5`,
        [baseDomain]
      ),
      // 4. Score comparison (last 2 executions)
      query(
        `SELECT global_score, created_at
         FROM executions
         WHERE base_domain = $1 AND status = 'completed' AND global_score IS NOT NULL
         ORDER BY created_at DESC
         LIMIT 2`,
        [baseDomain]
      ),
      // 5. Latest agent scores
      query(
        `SELECT ar.agent_name, ar.agent_score
         FROM agent_results ar
         JOIN executions e ON ar.execution_id = e.id
         WHERE e.base_domain = $1 AND e.status = 'completed'
           AND e.id = (
             SELECT id FROM executions
             WHERE base_domain = $1 AND status = 'completed'
             ORDER BY created_at DESC LIMIT 1
           )
           AND ar.status = 'completed'`,
        [baseDomain]
      )
    ]);

    const scoreEvolution = scoreEvolutionResult.rows.map((r) => ({
      date: r.date,
      globalScore: r.global_score ? parseFloat(r.global_score) : null
    }));

    const km = keyMetricsResult.rows[0];
    const keyMetrics = {
      averageScore: km.average_score ? parseFloat(parseFloat(km.average_score).toFixed(1)) : null,
      bestScore: km.best_score ? parseFloat(km.best_score) : null,
      worstScore: km.worst_score ? parseFloat(km.worst_score) : null,
      totalExecutions: parseInt(km.total_executions, 10)
    };

    const issueTrends = issueTrendsResult.rows.map((r) => ({
      date: r.date,
      critical: parseInt(r.critical, 10),
      high: parseInt(r.high, 10),
      medium: parseInt(r.medium, 10),
      low: parseInt(r.low, 10),
      informative: parseInt(r.informative, 10)
    }));

    const compRows = scoreComparisonResult.rows;
    let scoreComparison = null;
    if (compRows.length >= 1) {
      const current = { globalScore: parseFloat(compRows[0].global_score) };
      const previous = compRows.length >= 2
        ? { globalScore: parseFloat(compRows[1].global_score) }
        : null;
      scoreComparison = { current, previous };
    }

    const latestAgentScores = {};
    for (const row of latestAgentScoresResult.rows) {
      latestAgentScores[row.agent_name] = row.agent_score
        ? parseFloat(row.agent_score)
        : null;
    }

    return {
      scoreEvolution,
      keyMetrics,
      issueTrends,
      scoreComparison,
      latestAgentScores
    };
  });
};

/**
 * Format a raw domain row to camelCase.
 * @param {Object} row - Database row
 * @returns {Object} Formatted domain object
 */
const formatDomain = (row) => ({
  baseDomain: row.base_domain,
  firstSeen: row.first_seen,
  lastSeen: row.last_seen,
  executionCount: parseInt(row.execution_count, 10)
});

module.exports = {
  findAll,
  findByDomain,
  getExecutionsByDomain,
  getDashboardData
};
