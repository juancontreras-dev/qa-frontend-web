const executionRepository = require('./execution-repository');
const { logger } = require('../shared/utils/logger');

/**
 * Extract the base domain (scheme + hostname) from a full URL.
 * @param {string} url - Full URL string
 * @returns {string} Base domain (e.g., "https://example.com")
 */
const extractBaseDomain = (url) => {
  const parsed = new URL(url);
  return `${parsed.protocol}//${parsed.hostname}`;
};

/**
 * Start a new audit execution.
 * Creates the execution record and triggers async orchestration.
 * @param {Object} params
 * @param {string} params.targetUrl - Target URL to audit
 * @param {string[]} params.agents - Agent names to execute
 * @returns {Promise<Object>} Created execution with initial agent results
 */
const startExecution = async ({ targetUrl, agents }) => {
  const baseDomain = extractBaseDomain(targetUrl);

  const execution = await executionRepository.createExecution({
    baseDomain,
    targetUrl,
    agents
  });

  // Trigger orchestration asynchronously — do not await
  setImmediate(async () => {
    try {
      const { runExecution } = require('../orchestrator/orchestrator-service');
      await runExecution(execution.id);
    } catch (error) {
      logger.error('Async orchestration failed', {
        executionId: execution.id,
        error: error.message
      });
    }
  });

  // Return execution with initial pending agent results
  const fullExecution = await executionRepository.findById(execution.id);
  return fullExecution || execution;
};

/**
 * Get an execution by its ID.
 * @param {string} id - Execution UUID
 * @returns {Promise<Object|null>} Execution with agent results and findings, or null
 */
const getExecution = async (id) => {
  return executionRepository.findById(id);
};

module.exports = { extractBaseDomain, startExecution, getExecution };
