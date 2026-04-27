const { logger } = require('../shared/utils/logger');
const executionRepository = require('../executions/execution-repository');
const { crawlSite } = require('./crawler-service');
const { createAgent } = require('./agent-factory');
const { calculateGlobalScore } = require('./score-calculator');

/**
 * Run a full audit execution: crawl, dispatch agents, calculate score, persist.
 * @param {string} executionId - UUID of the execution to run
 * @returns {Promise<void>}
 */
const runExecution = async (executionId) => {
  let execution;
  try {
    execution = await executionRepository.findById(executionId);
    if (!execution) {
      logger.error('Execution not found for orchestration', { executionId });
      return;
    }

    // Phase 1: Crawl the target site
    const { pages, techStack, screenshots } = await crawlSite(
      execution.targetUrl,
      null // browserContext — null when MCP Playwright is not available
    );

    await executionRepository.updateStatus(executionId, 'running', {
      discoveredPages: pages,
      techStack,
      screenshots
    });

    // Phase 2: Dispatch agents in parallel
    const agentNames = execution.agentsRequested;
    const agentResults = await dispatchAgents(executionId, agentNames, pages);

    // Phase 3: Calculate global score
    const globalScore = calculateGlobalScore(agentResults);

    // Phase 4: Persist final results
    await executionRepository.updateStatus(executionId, 'completed', {
      globalScore,
      completedAt: new Date().toISOString()
    });

    logger.info('Execution completed', { executionId, globalScore });
  } catch (error) {
    logger.error('Execution failed', { executionId, error: error.message, stack: error.stack });
    try {
      await executionRepository.updateStatus(executionId, 'failed', {
        completedAt: new Date().toISOString()
      });
    } catch (updateError) {
      logger.error('Failed to update execution status to failed', {
        executionId,
        error: updateError.message
      });
    }
  }
};

/**
 * Dispatch all requested agents in parallel using Promise.allSettled.
 * Failed agents are logged but do not interrupt others.
 * @param {string} executionId - Execution UUID
 * @param {string[]} agentNames - Agent names to dispatch
 * @param {Array<Object>} pages - Discovered pages
 * @returns {Promise<Array<Object>>} Array of agent result objects
 */
const dispatchAgents = async (executionId, agentNames, pages) => {
  const results = await Promise.allSettled(
    agentNames.map(async (agentName) => {
      await updateAgentStatus(executionId, agentName, 'running');

      try {
        const agent = createAgent(agentName);
        const result = await agent.analyze(pages, null);

        await updateAgentStatus(executionId, agentName, 'completed', {
          agentScore: result.agentScore,
          summary: result.summary || {}
        });

        await persistFindings(executionId, agentName, result.findings || []);

        return {
          agentName,
          status: 'completed',
          agentScore: result.agentScore,
          findings: result.findings || [],
          summary: result.summary || {}
        };
      } catch (error) {
        logger.error('Agent execution failed', {
          executionId,
          agentName,
          error: error.message
        });

        await updateAgentStatus(executionId, agentName, 'failed', {
          errorMessage: error.message
        });

        return {
          agentName,
          status: 'failed',
          agentScore: null,
          findings: [],
          errorMessage: error.message
        };
      }
    })
  );

  return results.map((result, index) => {
    if (result.status === 'fulfilled') {
      return result.value;
    }
    return {
      agentName: agentNames[index],
      status: 'failed',
      agentScore: null,
      findings: [],
      errorMessage: result.reason?.message || 'Error desconocido'
    };
  });
};

/**
 * Update the status of an agent result in the database.
 * @param {string} executionId - Execution UUID
 * @param {string} agentName - Agent name
 * @param {string} status - New status
 * @param {Object} [extra={}] - Additional fields (agentScore, summary, errorMessage)
 * @returns {Promise<void>}
 */
const updateAgentStatus = async (executionId, agentName, status, extra = {}) => {
  try {
    await executionRepository.updateResults(executionId, agentName, {
      status,
      ...extra
    });
  } catch (error) {
    logger.error('Failed to update agent status', {
      executionId,
      agentName,
      status,
      error: error.message
    });
  }
};

/**
 * Persist findings for an agent into the database.
 * @param {string} executionId - Execution UUID
 * @param {string} agentName - Agent name
 * @param {Array<Object>} findings - Findings to persist
 * @returns {Promise<void>}
 */
const persistFindings = async (executionId, agentName, findings) => {
  try {
    await executionRepository.insertFindings(executionId, agentName, findings);
  } catch (error) {
    logger.error('Failed to persist findings', {
      executionId,
      agentName,
      findingsCount: findings.length,
      error: error.message
    });
  }
};

module.exports = { runExecution };
