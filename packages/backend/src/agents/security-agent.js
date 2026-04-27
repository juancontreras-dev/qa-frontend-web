const BaseAgent = require('./base-agent');
const { logger } = require('../shared/utils/logger');

/**
 * Security Agent — analyzes security headers and performs injection tests.
 * Prefix: SEC-
 * Checks 7 security headers and tests for XSS, SQL injection, and path traversal.
 */
class SecurityAgent extends BaseAgent {
  constructor() {
    super('security', 'SEC');

    /** @type {Array<{ name: string, key: string, severity: string }>} */
    this.requiredHeaders = [
      { name: 'Content-Security-Policy', key: 'content-security-policy', severity: 'high' },
      { name: 'Strict-Transport-Security', key: 'strict-transport-security', severity: 'high' },
      { name: 'X-Frame-Options', key: 'x-frame-options', severity: 'medium' },
      { name: 'X-Content-Type-Options', key: 'x-content-type-options', severity: 'medium' },
      { name: 'Referrer-Policy', key: 'referrer-policy', severity: 'low' },
      { name: 'Permissions-Policy', key: 'permissions-policy', severity: 'low' },
      { name: 'X-XSS-Protection', key: 'x-xss-protection', severity: 'low' }
    ];
  }

  /**
   * Analyze pages for security issues.
   * @param {Array<Object>} pages - Discovered pages
   * @param {Object} [browserContext] - MCP Playwright browser context
   * @returns {Promise<{ agentScore: number, findings: Array<Object>, summary: Object }>}
   */
  async analyze(pages, browserContext) {
    const findings = [];

    for (const page of pages) {
      try {
        const headerFindings = await this.analyzeHeaders(page, browserContext);
        findings.push(...headerFindings);

        const injectionFindings = await this.analyzeInjections(page, browserContext);
        findings.push(...injectionFindings);
      } catch (error) {
        logger.warn('SecurityAgent: page analysis failed', {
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
   * Analyze security headers for a single page.
   * @param {Object} pageInfo - Page info
   * @param {Object} [browserContext] - Browser context
   * @returns {Promise<Array<Object>>} Header-related findings
   */
  async analyzeHeaders(pageInfo, browserContext) {
    const findings = [];
    const pageUrl = pageInfo.url;

    if (!browserContext) return findings;

    try {
      const page = await browserContext.newPage();
      const response = await page.goto(pageUrl, { waitUntil: 'networkidle', timeout: 30000 });
      const headers = response ? response.headers() : {};

      for (const header of this.requiredHeaders) {
        const value = headers[header.key];

        if (!value) {
          findings.push({
            findingId: this.generateFindingId(),
            severity: header.severity,
            description: `Cabecera de seguridad faltante: ${header.name}`,
            pageUrl,
            recommendation: `Configurar la cabecera ${header.name} en el servidor`,
            metadata: { header: header.name, status: 'FAIL', value: null }
          });
        } else {
          const quality = this.evaluateHeaderQuality(header.name, value);
          if (quality === 'WARN') {
            findings.push({
              findingId: this.generateFindingId(),
              severity: 'low',
              description: `Cabecera ${header.name} configurada con valor débil: ${value}`,
              pageUrl,
              recommendation: `Fortalecer la configuración de ${header.name}`,
              metadata: { header: header.name, status: 'WARN', value }
            });
          }
        }
      }

      await page.close();
    } catch (error) {
      logger.warn('SecurityAgent: header analysis failed', {
        url: pageUrl,
        error: error.message
      });
    }

    return findings;
  }

  /**
   * Evaluate the quality of a security header value.
   * @param {string} headerName - Header name
   * @param {string} value - Header value
   * @returns {'PASS'|'WARN'} Quality assessment
   */
  evaluateHeaderQuality(headerName, value) {
    if (headerName === 'Content-Security-Policy') {
      if (value.includes('unsafe-inline') || value.includes('unsafe-eval')) {
        return 'WARN';
      }
    }
    if (headerName === 'X-XSS-Protection' && value === '0') {
      return 'WARN';
    }
    return 'PASS';
  }

  /**
   * Perform injection tests (XSS, SQL, path traversal) on discovered inputs.
   * @param {Object} pageInfo - Page info
   * @param {Object} [browserContext] - Browser context
   * @returns {Promise<Array<Object>>} Injection-related findings
   */
  async analyzeInjections(pageInfo, browserContext) {
    const findings = [];
    const pageUrl = pageInfo.url;

    if (!browserContext) return findings;

    const injectionPayloads = [
      { type: 'XSS', payload: '<script>alert("xss")</script>', severity: 'critical' },
      { type: 'SQL', payload: "' OR '1'='1", severity: 'critical' },
      { type: 'Path Traversal', payload: '../../etc/passwd', severity: 'high' }
    ];

    try {
      const page = await browserContext.newPage();
      await page.goto(pageUrl, { waitUntil: 'networkidle', timeout: 30000 });

      const inputs = await page.evaluate(() => {
        return Array.from(document.querySelectorAll('input[type="text"], input:not([type]), textarea'))
          .map((el, i) => ({ index: i, name: el.name || el.id || `input-${i}` }));
      });

      for (const input of inputs) {
        for (const test of injectionPayloads) {
          try {
            const reflected = await page.evaluate(
              ({ idx, payload }) => {
                const els = document.querySelectorAll('input[type="text"], input:not([type]), textarea');
                const el = els[idx];
                if (!el) return false;
                el.value = payload;
                el.dispatchEvent(new Event('input', { bubbles: true }));
                return document.body.innerHTML.includes(payload);
              },
              { idx: input.index, payload: test.payload }
            );

            if (reflected) {
              findings.push({
                findingId: this.generateFindingId(),
                severity: test.severity,
                description: `Posible vulnerabilidad de ${test.type} en campo "${input.name}"`,
                pageUrl,
                recommendation: `Sanitizar y validar la entrada del campo "${input.name}" contra ${test.type}`,
                metadata: { testType: test.type, field: input.name, status: 'FAIL' }
              });
            }
          } catch (testError) {
            logger.warn('SecurityAgent: injection test failed', {
              url: pageUrl,
              testType: test.type,
              error: testError.message
            });
          }
        }
      }

      await page.close();
    } catch (error) {
      logger.warn('SecurityAgent: injection analysis failed', {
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

module.exports = SecurityAgent;
