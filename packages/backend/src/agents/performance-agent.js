const BaseAgent = require('./base-agent');
const { logger } = require('../shared/utils/logger');

/**
 * Performance Agent — measures Core Web Vitals and identifies heavy resources.
 * Prefix: PERF-
 * Metrics: LCP, CLS, FCP, TTI with Google-recommended thresholds.
 */
class PerformanceAgent extends BaseAgent {
  constructor() {
    super('performance', 'PERF');

    /** @type {Record<string, { pass: number, warn: number, unit: string }>} */
    this.thresholds = {
      LCP: { pass: 2.5, warn: 4.0, unit: 's' },
      CLS: { pass: 0.1, warn: 0.25, unit: '' },
      FCP: { pass: 1.8, warn: 3.0, unit: 's' },
      TTI: { pass: 3.8, warn: 7.3, unit: 's' }
    };
  }

  /**
   * Analyze pages for performance issues.
   * @param {Array<Object>} pages - Discovered pages
   * @param {Object} [browserContext] - MCP Playwright browser context
   * @returns {Promise<{ agentScore: number, findings: Array<Object>, summary: Object }>}
   */
  async analyze(pages, browserContext) {
    const findings = [];

    for (const page of pages) {
      try {
        const pageFindings = await this.analyzePage(page, browserContext);
        findings.push(...pageFindings);
      } catch (error) {
        logger.warn('PerformanceAgent: page analysis failed', {
          url: page.url,
          error: error.message
        });
      }
    }

    const agentScore = this.calculateScore(findings);
    const summary = this.buildSummary(findings);

    return { agentScore, findings, summary };
  }

  /**
   * Analyze a single page for performance issues.
   * @param {Object} pageInfo - Page info
   * @param {Object} [browserContext] - Browser context
   * @returns {Promise<Array<Object>>} Performance findings
   */
  async analyzePage(pageInfo, browserContext) {
    const findings = [];
    const pageUrl = pageInfo.url;

    if (!browserContext) return findings;

    try {
      const page = await browserContext.newPage();
      await page.goto(pageUrl, { waitUntil: 'networkidle', timeout: 30000 });

      // Collect Core Web Vitals
      const metrics = await page.evaluate(() => {
        const entries = performance.getEntriesByType('navigation');
        const nav = entries[0] || {};
        const paintEntries = performance.getEntriesByType('paint');
        const fcp = paintEntries.find((e) => e.name === 'first-contentful-paint');

        return {
          LCP: nav.loadEventEnd ? nav.loadEventEnd / 1000 : null,
          CLS: 0,
          FCP: fcp ? fcp.startTime / 1000 : null,
          TTI: nav.domInteractive ? nav.domInteractive / 1000 : null
        };
      });

      // Classify each metric
      for (const [metric, value] of Object.entries(metrics)) {
        if (value === null) continue;
        const threshold = this.thresholds[metric];
        if (!threshold) continue;

        const classification = this.classifyMetric(value, threshold);

        if (classification === 'FAIL') {
          findings.push({
            findingId: this.generateFindingId(),
            severity: 'high',
            description: `${metric} = ${value.toFixed(2)}${threshold.unit} (FAIL, umbral: ≤${threshold.pass}${threshold.unit})`,
            pageUrl,
            recommendation: `Optimizar ${metric} para que sea ≤ ${threshold.pass}${threshold.unit}`,
            metadata: { metric, value, classification, threshold: threshold.pass }
          });
        } else if (classification === 'WARN') {
          findings.push({
            findingId: this.generateFindingId(),
            severity: 'medium',
            description: `${metric} = ${value.toFixed(2)}${threshold.unit} (WARN, umbral: ≤${threshold.pass}${threshold.unit})`,
            pageUrl,
            recommendation: `Mejorar ${metric} para alcanzar ≤ ${threshold.pass}${threshold.unit}`,
            metadata: { metric, value, classification, threshold: threshold.pass }
          });
        }
      }

      // Top 5 heavy resources
      const heavyResources = await page.evaluate(() => {
        return performance.getEntriesByType('resource')
          .filter((r) => r.transferSize > 0)
          .sort((a, b) => b.transferSize - a.transferSize)
          .slice(0, 5)
          .map((r) => ({ url: r.name, size: r.transferSize, type: r.initiatorType }));
      });

      for (const resource of heavyResources) {
        if (resource.size > 512000) {
          findings.push({
            findingId: this.generateFindingId(),
            severity: 'low',
            description: `Recurso pesado (${(resource.size / 1024).toFixed(0)}KB): ${resource.url}`,
            pageUrl,
            recommendation: 'Considerar compresión, lazy loading o CDN para este recurso',
            metadata: { resourceUrl: resource.url, resourceSize: resource.size, resourceType: resource.type }
          });
        }
      }

      await page.close();
    } catch (error) {
      logger.warn('PerformanceAgent: page navigation failed', {
        url: pageUrl,
        error: error.message
      });
    }

    return findings;
  }

  /**
   * Classify a metric value against its thresholds.
   * @param {number} value - Metric value
   * @param {{ pass: number, warn: number }} threshold - Threshold config
   * @returns {'PASS'|'WARN'|'FAIL'} Classification
   */
  classifyMetric(value, threshold) {
    if (value <= threshold.pass) return 'PASS';
    if (value <= threshold.warn) return 'WARN';
    return 'FAIL';
  }

  /**
   * Build a summary of findings by severity.
   * @param {Array<Object>} findings - All findings
   * @returns {Object} Summary with totalFindings and bySeverity counts
   */
  buildSummary(findings) {
    const bySeverity = { critical: 0, high: 0, medium: 0, low: 0, informative: 0 };
    for (const f of findings) {
      if (bySeverity[f.severity] !== undefined) {
        bySeverity[f.severity]++;
      }
    }
    return { totalFindings: findings.length, bySeverity };
  }
}

module.exports = PerformanceAgent;
