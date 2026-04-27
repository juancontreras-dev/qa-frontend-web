const BaseAgent = require('./base-agent');
const { logger } = require('../shared/utils/logger');

/**
 * Frontend Findings Agent — detects bad practices in HTML, CSS, and JavaScript.
 * Prefix: FE-
 * Detects: HTTP 404, JS errors, console.log, deprecated APIs, oversized images, failed requests.
 */
class FrontendFindingsAgent extends BaseAgent {
  constructor() {
    super('frontend_findings', 'FE');
  }

  /**
   * Analyze pages for frontend quality issues.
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
        logger.warn('FrontendFindingsAgent: page analysis failed', {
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
   * Analyze a single page for frontend issues.
   * @param {Object} pageInfo - Page info object
   * @param {Object} [browserContext] - Browser context
   * @returns {Promise<Array<Object>>} Findings for this page
   */
  async analyzePage(pageInfo, browserContext) {
    const findings = [];
    const pageUrl = pageInfo.url;

    if (!browserContext) {
      return findings;
    }

    try {
      const page = await browserContext.newPage();
      const errors = [];
      const consoleLogs = [];
      const failedRequests = [];

      page.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text());
        if (msg.type() === 'log') consoleLogs.push(msg.text());
      });

      page.on('requestfailed', (req) => {
        failedRequests.push({ url: req.url(), failure: req.failure()?.errorText });
      });

      const response = await page.goto(pageUrl, { waitUntil: 'networkidle', timeout: 30000 });

      // Check for HTTP 404
      if (response && response.status() === 404) {
        findings.push({
          findingId: this.generateFindingId(),
          severity: 'high',
          description: `Recurso retorna HTTP 404: ${pageUrl}`,
          pageUrl,
          recommendation: 'Verificar que la URL sea correcta o implementar redirección',
          metadata: { statusCode: 404 }
        });
      }

      // JS console errors
      for (const error of errors) {
        findings.push({
          findingId: this.generateFindingId(),
          severity: 'medium',
          description: `Error de consola JavaScript: ${error.substring(0, 200)}`,
          pageUrl,
          recommendation: 'Corregir el error de JavaScript en la consola del navegador',
          metadata: { errorText: error }
        });
      }

      // console.log left in production
      if (consoleLogs.length > 0) {
        findings.push({
          findingId: this.generateFindingId(),
          severity: 'low',
          description: `Se detectaron ${consoleLogs.length} sentencias console.log en producción`,
          pageUrl,
          recommendation: 'Eliminar sentencias console.log antes de desplegar a producción',
          metadata: { count: consoleLogs.length }
        });
      }

      // Check for deprecated APIs
      const deprecatedApis = await page.evaluate(() => {
        const deprecated = [];
        if (typeof document.all !== 'undefined') deprecated.push('document.all');
        return deprecated;
      });

      for (const api of deprecatedApis) {
        findings.push({
          findingId: this.generateFindingId(),
          severity: 'medium',
          description: `Uso de API obsoleta del navegador: ${api}`,
          pageUrl,
          recommendation: `Reemplazar ${api} con alternativas modernas`,
          metadata: { api }
        });
      }

      // Oversized images (>500KB)
      const images = await page.evaluate(() => {
        return performance.getEntriesByType('resource')
          .filter((r) => r.initiatorType === 'img' && r.transferSize > 512000)
          .map((r) => ({ url: r.name, size: r.transferSize }));
      });

      for (const img of images) {
        findings.push({
          findingId: this.generateFindingId(),
          severity: 'medium',
          description: `Imagen sobredimensionada (${(img.size / 1024).toFixed(0)}KB): ${img.url}`,
          pageUrl,
          recommendation: 'Comprimir imagen a menos de 500KB o usar formato WebP',
          metadata: { resourceUrl: img.url, resourceSize: img.size }
        });
      }

      // Failed network requests
      for (const req of failedRequests) {
        findings.push({
          findingId: this.generateFindingId(),
          severity: 'high',
          description: `Solicitud de red fallida: ${req.url}`,
          pageUrl,
          recommendation: 'Verificar la disponibilidad del recurso o implementar manejo de errores',
          metadata: { requestUrl: req.url, failure: req.failure }
        });
      }

      await page.close();
    } catch (error) {
      logger.warn('FrontendFindingsAgent: page navigation failed', {
        url: pageUrl,
        error: error.message
      });
    }

    return findings;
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

module.exports = FrontendFindingsAgent;
