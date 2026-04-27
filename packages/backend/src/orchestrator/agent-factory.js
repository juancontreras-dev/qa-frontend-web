const FrontendFindingsAgent = require('../agents/frontend-findings-agent');
const AccessibilityAgent = require('../agents/accessibility-agent');
const SecurityAgent = require('../agents/security-agent');
const PerformanceAgent = require('../agents/performance-agent');
const DesignSystemAgent = require('../agents/design-system-agent');

/**
 * Map of agent names to their constructor classes.
 * @type {Record<string, new () => import('../agents/base-agent')>}
 */
const AGENT_MAP = {
  frontend_findings: FrontendFindingsAgent,
  accessibility: AccessibilityAgent,
  security: SecurityAgent,
  performance: PerformanceAgent,
  design_system: DesignSystemAgent
};

/**
 * Instantiate an agent by name.
 * @param {string} agentName - One of the valid agent names
 * @returns {import('../agents/base-agent')} Agent instance
 * @throws {Error} If agent name is not recognized
 */
const createAgent = (agentName) => {
  const AgentClass = AGENT_MAP[agentName];
  if (!AgentClass) {
    throw new Error(`Unknown agent: ${agentName}`);
  }
  return new AgentClass();
};

module.exports = { createAgent };
