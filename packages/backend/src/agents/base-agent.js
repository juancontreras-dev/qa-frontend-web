/**
 * Abstract base class for all analysis agents.
 * Provides shared logic for finding ID generation and score calculation.
 */
class BaseAgent {
  /**
   * @param {string} name - Agent name (e.g., 'frontend_findings')
   * @param {string} prefix - Finding ID prefix (e.g., 'FE')
   */
  constructor(name, prefix) {
    this.name = name;
    this.prefix = prefix;
    this.findingCounter = 0;
  }

  /**
   * Generate a unique finding ID with the agent's prefix.
   * Format: PREFIX-NNN (e.g., FE-001, AC-002)
   * @returns {string} Finding ID
   */
  generateFindingId() {
    this.findingCounter += 1;
    return `${this.prefix}-${String(this.findingCounter).padStart(3, '0')}`;
  }

  /**
   * Calculate the agent score based on findings and severity weights.
   * Weights: critical=15, high=10, medium=5, low=2, informative=0.
   * Score = max(0, 100 - totalPenalty).
   * @param {Array<{ severity: string }>} findings - Array of findings
   * @returns {number} Score between 0 and 100
   */
  calculateScore(findings) {
    const weights = {
      critical: 15,
      high: 10,
      medium: 5,
      low: 2,
      informative: 0
    };
    const totalPenalty = findings.reduce(
      (sum, f) => sum + (weights[f.severity] || 0),
      0
    );
    return Math.max(0, 100 - totalPenalty);
  }

  /**
   * Execute the analysis on discovered pages.
   * Must be implemented by subclasses.
   * @param {Array<Object>} pages - Discovered pages from the crawler
   * @param {Object} [browserContext] - MCP Playwright browser context
   * @returns {Promise<{ agentScore: number, findings: Array<Object>, summary: Object }>}
   */
  async analyze(pages, browserContext) {
    throw new Error('analyze() must be implemented by subclass');
  }
}

module.exports = BaseAgent;
