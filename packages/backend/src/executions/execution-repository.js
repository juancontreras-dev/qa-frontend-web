const { v4: uuidv4 } = require('uuid');
const { query } = require('../shared/database/pool');
const { withRetry } = require('../shared/database/retry');
const { logger } = require('../shared/utils/logger');

/**
 * Create a new execution record with domain upsert and initial agent results.
 * @param {Object} params
 * @param {string} params.baseDomain - Extracted base domain
 * @param {string} params.targetUrl - Full target URL
 * @param {string[]} params.agents - List of agent names to execute
 * @returns {Promise<Object>} Created execution record
 */
const createExecution = async ({ baseDomain, targetUrl, agents }) => {
  return withRetry(async () => {
    const executionId = uuidv4();

    await query(
      `INSERT INTO domains (base_domain, first_seen, last_seen, execution_count)
       VALUES ($1, NOW(), NOW(), 1)
       ON CONFLICT (base_domain)
       DO UPDATE SET last_seen = NOW(), execution_count = domains.execution_count + 1`,
      [baseDomain]
    );

    const execResult = await query(
      `INSERT INTO executions (id, base_domain, target_url, status, agents_requested, created_at)
       VALUES ($1, $2, $3, 'running', $4, NOW())
       RETURNING id, base_domain, target_url, status, agents_requested, discovered_pages,
                 tech_stack, screenshots, global_score, created_at, completed_at`,
      [executionId, baseDomain, targetUrl, agents]
    );

    const agentInserts = agents.map((agentName) => {
      const agentId = uuidv4();
      return query(
        `INSERT INTO agent_results (id, execution_id, agent_name, status)
         VALUES ($1, $2, $3, 'pending')`,
        [agentId, executionId, agentName]
      );
    });
    await Promise.all(agentInserts);

    return formatExecution(execResult.rows[0]);
  });
};

/**
 * Find an execution by ID with joined agent results and findings.
 * @param {string} id - Execution UUID
 * @returns {Promise<Object|null>} Execution with nested agentResults and findings, or null
 */
const findById = async (id) => {
  return withRetry(async () => {
    const execResult = await query(
      `SELECT id, base_domain, target_url, status, agents_requested,
              discovered_pages, tech_stack, screenshots, global_score,
              created_at, completed_at
       FROM executions WHERE id = $1`,
      [id]
    );

    if (execResult.rows.length === 0) {
      return null;
    }

    const agentResult = await query(
      `SELECT id, execution_id, agent_name, status, agent_score,
              summary, error_message, started_at, completed_at
       FROM agent_results WHERE execution_id = $1
       ORDER BY agent_name`,
      [id]
    );

    const agentIds = agentResult.rows.map((r) => r.id);
    let findingsRows = [];
    if (agentIds.length > 0) {
      const findingsResult = await query(
        `SELECT id, agent_result_id, finding_id, severity, description,
                page_url, recommendation, metadata
         FROM findings WHERE agent_result_id = ANY($1)
         ORDER BY finding_id`,
        [agentIds]
      );
      findingsRows = findingsResult.rows;
    }

    const findingsByAgent = {};
    for (const f of findingsRows) {
      if (!findingsByAgent[f.agent_result_id]) {
        findingsByAgent[f.agent_result_id] = [];
      }
      findingsByAgent[f.agent_result_id].push(formatFinding(f));
    }

    const execution = formatExecution(execResult.rows[0]);
    execution.agentResults = agentResult.rows.map((ar) => ({
      agentName: ar.agent_name,
      status: ar.status,
      agentScore: ar.agent_score ? parseFloat(ar.agent_score) : null,
      summary: ar.summary || {},
      errorMessage: ar.error_message,
      findings: findingsByAgent[ar.id] || [],
      startedAt: ar.started_at,
      completedAt: ar.completed_at
    }));

    return execution;
  });
};

/**
 * Update the status of an execution.
 * @param {string} id - Execution UUID
 * @param {string} status - New status value
 * @param {Object} [extra={}] - Additional fields to update (globalScore, completedAt)
 * @returns {Promise<void>}
 */
const updateStatus = async (id, status, extra = {}) => {
  return withRetry(async () => {
    const sets = ['status = $2'];
    const params = [id, status];
    let paramIndex = 3;

    if (extra.globalScore !== undefined) {
      sets.push(`global_score = $${paramIndex}`);
      params.push(extra.globalScore);
      paramIndex++;
    }
    if (extra.completedAt !== undefined) {
      sets.push(`completed_at = $${paramIndex}`);
      params.push(extra.completedAt);
      paramIndex++;
    }
    if (extra.discoveredPages !== undefined) {
      sets.push(`discovered_pages = $${paramIndex}`);
      params.push(JSON.stringify(extra.discoveredPages));
      paramIndex++;
    }
    if (extra.techStack !== undefined) {
      sets.push(`tech_stack = $${paramIndex}`);
      params.push(JSON.stringify(extra.techStack));
      paramIndex++;
    }
    if (extra.screenshots !== undefined) {
      sets.push(`screenshots = $${paramIndex}`);
      params.push(JSON.stringify(extra.screenshots));
      paramIndex++;
    }

    await query(
      `UPDATE executions SET ${sets.join(', ')} WHERE id = $1`,
      params
    );
  });
};

/**
 * Update agent result status, score, summary, and error message.
 * @param {string} executionId - Execution UUID
 * @param {string} agentName - Agent name
 * @param {Object} updates - Fields to update
 * @param {string} [updates.status] - New agent status
 * @param {number} [updates.agentScore] - Agent score
 * @param {Object} [updates.summary] - Agent summary
 * @param {string} [updates.errorMessage] - Error message if failed
 * @returns {Promise<void>}
 */
const updateResults = async (executionId, agentName, updates) => {
  return withRetry(async () => {
    const sets = [];
    const params = [executionId, agentName];
    let paramIndex = 3;

    if (updates.status !== undefined) {
      sets.push(`status = $${paramIndex}`);
      params.push(updates.status);
      paramIndex++;
    }
    if (updates.agentScore !== undefined) {
      sets.push(`agent_score = $${paramIndex}`);
      params.push(updates.agentScore);
      paramIndex++;
    }
    if (updates.summary !== undefined) {
      sets.push(`summary = $${paramIndex}`);
      params.push(JSON.stringify(updates.summary));
      paramIndex++;
    }
    if (updates.errorMessage !== undefined) {
      sets.push(`error_message = $${paramIndex}`);
      params.push(updates.errorMessage);
      paramIndex++;
    }
    if (updates.status === 'running') {
      sets.push(`started_at = $${paramIndex}`);
      params.push(new Date().toISOString());
      paramIndex++;
    }
    if (updates.status === 'completed' || updates.status === 'failed') {
      sets.push(`completed_at = $${paramIndex}`);
      params.push(new Date().toISOString());
      paramIndex++;
    }

    if (sets.length === 0) return;

    await query(
      `UPDATE agent_results SET ${sets.join(', ')}
       WHERE execution_id = $1 AND agent_name = $2`,
      params
    );
  });
};

/**
 * Insert findings for an agent result.
 * @param {string} executionId - Execution UUID
 * @param {string} agentName - Agent name
 * @param {Array<Object>} findings - Array of finding objects
 * @returns {Promise<void>}
 */
const insertFindings = async (executionId, agentName, findings) => {
  if (!findings || findings.length === 0) return;

  return withRetry(async () => {
    const arResult = await query(
      `SELECT id FROM agent_results WHERE execution_id = $1 AND agent_name = $2`,
      [executionId, agentName]
    );

    if (arResult.rows.length === 0) {
      logger.warn('Agent result not found for findings insert', { executionId, agentName });
      return;
    }

    const agentResultId = arResult.rows[0].id;

    const inserts = findings.map((f) => {
      const findingUuid = uuidv4();
      return query(
        `INSERT INTO findings (id, agent_result_id, finding_id, severity, description, page_url, recommendation, metadata)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
        [
          findingUuid,
          agentResultId,
          f.findingId,
          f.severity,
          f.description,
          f.pageUrl || null,
          f.recommendation || null,
          JSON.stringify(f.metadata || {})
        ]
      );
    });

    await Promise.all(inserts);
  });
};

/**
 * Format a raw execution row to camelCase.
 * @param {Object} row - Database row
 * @returns {Object} Formatted execution object
 */
const formatExecution = (row) => ({
  id: row.id,
  baseDomain: row.base_domain,
  targetUrl: row.target_url,
  status: row.status,
  agentsRequested: row.agents_requested,
  discoveredPages: row.discovered_pages || [],
  techStack: row.tech_stack || {},
  screenshots: row.screenshots || [],
  globalScore: row.global_score ? parseFloat(row.global_score) : null,
  createdAt: row.created_at,
  completedAt: row.completed_at
});

/**
 * Format a raw finding row to camelCase.
 * @param {Object} row - Database row
 * @returns {Object} Formatted finding object
 */
const formatFinding = (row) => ({
  findingId: row.finding_id,
  severity: row.severity,
  description: row.description,
  pageUrl: row.page_url,
  recommendation: row.recommendation,
  metadata: row.metadata || {}
});

module.exports = {
  createExecution,
  findById,
  updateStatus,
  updateResults,
  insertFindings
};
