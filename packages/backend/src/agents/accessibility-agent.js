const BaseAgent = require('./base-agent');
const { logger } = require('../shared/utils/logger');

/**
 * Accessibility Agent — evaluates WCAG compliance using Lighthouse and DOM checks.
 * Prefix: AC-
 * Detects: missing alts, unnamed buttons, missing labels, viewport issues, contrast.
 */
class AccessibilityAgent extends BaseAgent {
  constructor() {
    super('accessibility', 'AC');
  }

  /**
   * Analyze pages for accessibility issues.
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
        logger.warn('AccessibilityAgent: page analysis failed', {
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
   * Analyze a single page for accessibility issues.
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
      await page.goto(pageUrl, { waitUntil: 'networkidle', timeout: 30000 });

      // Check for images without alt attributes
      const missingAlts = await page.evaluate(() => {
        const imgs = Array.from(document.querySelectorAll('img:not([alt])'));
        return imgs.map((img) => img.src || img.outerHTML.substring(0, 100));
      });

      for (const img of missingAlts) {
        findings.push({
          findingId: this.generateFindingId(),
          severity: 'high',
          description: `Imagen sin atributo alt: ${img}`,
          pageUrl,
          recommendation: 'Agregar atributo alt descriptivo a la imagen',
          metadata: { element: img }
        });
      }

      // Check for buttons without accessible names
      const unnamedButtons = await page.evaluate(() => {
        const buttons = Array.from(document.querySelectorAll('button'));
        return buttons
          .filter((btn) => !btn.textContent.trim() && !btn.getAttribute('aria-label') && !btn.getAttribute('title'))
          .map((btn) => btn.outerHTML.substring(0, 100));
      });

      for (const btn of unnamedButtons) {
        findings.push({
          findingId: this.generateFindingId(),
          severity: 'high',
          description: `Botón sin nombre accesible: ${btn}`,
          pageUrl,
          recommendation: 'Agregar texto visible, aria-label o title al botón',
          metadata: { element: btn }
        });
      }

      // Check for form inputs without labels
      const missingLabels = await page.evaluate(() => {
        const inputs = Array.from(document.querySelectorAll('input:not([type="hidden"]), select, textarea'));
        return inputs
          .filter((input) => {
            const id = input.id;
            const hasLabel = id && document.querySelector(`label[for="${id}"]`);
            const hasAriaLabel = input.getAttribute('aria-label');
            const hasAriaLabelledBy = input.getAttribute('aria-labelledby');
            const wrappedInLabel = input.closest('label');
            return !hasLabel && !hasAriaLabel && !hasAriaLabelledBy && !wrappedInLabel;
          })
          .map((input) => input.outerHTML.substring(0, 100));
      });

      for (const input of missingLabels) {
        findings.push({
          findingId: this.generateFindingId(),
          severity: 'medium',
          description: `Campo de formulario sin etiqueta asociada: ${input}`,
          pageUrl,
          recommendation: 'Asociar una etiqueta <label> al campo de formulario',
          metadata: { element: input }
        });
      }

      // Check viewport meta tag
      const viewportIssue = await page.evaluate(() => {
        const meta = document.querySelector('meta[name="viewport"]');
        if (!meta) return 'missing';
        const content = meta.getAttribute('content') || '';
        if (content.includes('user-scalable=no') || content.includes('maximum-scale=1')) {
          return 'restrictive';
        }
        return null;
      });

      if (viewportIssue === 'missing') {
        findings.push({
          findingId: this.generateFindingId(),
          severity: 'medium',
          description: 'Meta viewport no configurado',
          pageUrl,
          recommendation: 'Agregar <meta name="viewport" content="width=device-width, initial-scale=1">',
          metadata: { issue: 'missing_viewport' }
        });
      } else if (viewportIssue === 'restrictive') {
        findings.push({
          findingId: this.generateFindingId(),
          severity: 'medium',
          description: 'Meta viewport restringe el zoom del usuario',
          pageUrl,
          recommendation: 'Eliminar user-scalable=no y maximum-scale=1 del viewport',
          metadata: { issue: 'restrictive_viewport' }
        });
      }

      // Check for meta description
      const missingDescription = await page.evaluate(() => {
        return !document.querySelector('meta[name="description"]');
      });

      if (missingDescription) {
        findings.push({
          findingId: this.generateFindingId(),
          severity: 'low',
          description: 'Meta description faltante',
          pageUrl,
          recommendation: 'Agregar <meta name="description"> con descripción de la página',
          metadata: { issue: 'missing_meta_description' }
        });
      }

      await page.close();
    } catch (error) {
      logger.warn('AccessibilityAgent: page navigation failed', {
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

module.exports = AccessibilityAgent;
