const BaseAgent = require('./base-agent');
const { logger } = require('../shared/utils/logger');

/**
 * Design System Agent — evaluates adoption of the Seguros Bolívar UI library (sb-ui).
 * Prefix: DS-
 * Detects: hardcoded colors, manual spacing, manual typography, !important, inline styles.
 * Calculates adoption percentage.
 */
class DesignSystemAgent extends BaseAgent {
  constructor() {
    super('design_system', 'DS');

    /** @type {string[]} Known sb-ui component class prefixes */
    this.sbUiPrefixes = [
      'sb-ui-btn', 'sb-ui-input', 'sb-ui-table', 'sb-ui-alert',
      'sb-ui-badge', 'sb-ui-tabs', 'sb-ui-card', 'sb-ui-modal',
      'sb-ui-toast', 'sb-ui-calendar', 'sb-ui-file-upload',
      'sb-ui-checkbox', 'sb-ui-radio', 'sb-ui-select', 'sb-ui-switch',
      'sb-ui-tooltip', 'sb-ui-pagination', 'sb-ui-breadcrumb',
      'sb-ui-accordion', 'sb-ui-progress', 'sb-ui-spinner'
    ];

    /** @type {string[]} Native HTML elements that have sb-ui equivalents */
    this.nativeEquivalents = [
      'button', 'input', 'select', 'textarea', 'table'
    ];
  }

  /**
   * Analyze pages for design system adoption.
   * @param {Array<Object>} pages - Discovered pages
   * @param {Object} [browserContext] - MCP Playwright browser context
   * @returns {Promise<{ agentScore: number, findings: Array<Object>, summary: Object }>}
   */
  async analyze(pages, browserContext) {
    const findings = [];
    let totalSbUiComponents = 0;
    let totalComponents = 0;

    for (const page of pages) {
      try {
        const result = await this.analyzePage(page, browserContext);
        findings.push(...result.findings);
        totalSbUiComponents += result.sbUiCount;
        totalComponents += result.totalCount;
      } catch (error) {
        logger.warn('DesignSystemAgent: page analysis failed', {
          url: page.url,
          error: error.message
        });
      }
    }

    const adoptionPercentage = totalComponents > 0
      ? parseFloat(((totalSbUiComponents / totalComponents) * 100).toFixed(1))
      : 0;

    const agentScore = this.calculateScore(findings);
    const summary = this.buildSummary(findings, adoptionPercentage, totalSbUiComponents, totalComponents);

    return { agentScore, findings, summary };
  }

  /**
   * Analyze a single page for design system adoption.
   * @param {Object} pageInfo - Page info
   * @param {Object} [browserContext] - Browser context
   * @returns {Promise<{ findings: Array<Object>, sbUiCount: number, totalCount: number }>}
   */
  async analyzePage(pageInfo, browserContext) {
    const findings = [];
    let sbUiCount = 0;
    let totalCount = 0;
    const pageUrl = pageInfo.url;

    if (!browserContext) {
      return { findings, sbUiCount, totalCount };
    }

    try {
      const page = await browserContext.newPage();
      await page.goto(pageUrl, { waitUntil: 'networkidle', timeout: 30000 });

      // Catalog sb-ui components vs native HTML
      const componentAnalysis = await page.evaluate((prefixes) => {
        const allElements = document.querySelectorAll('*');
        let sbUi = 0;
        let native = 0;
        const nativeWithoutSbUi = [];

        for (const el of allElements) {
          const classes = el.className && typeof el.className === 'string' ? el.className : '';
          const isSbUi = prefixes.some((prefix) => classes.includes(prefix));

          if (isSbUi) {
            sbUi++;
          }

          const tag = el.tagName.toLowerCase();
          if (['button', 'input', 'select', 'textarea', 'table'].includes(tag)) {
            native++;
            if (!isSbUi) {
              nativeWithoutSbUi.push({ tag, classes: classes.substring(0, 100) });
            }
          }
        }

        return { sbUi, native, total: sbUi + native, nativeWithoutSbUi };
      }, this.sbUiPrefixes);

      sbUiCount = componentAnalysis.sbUi;
      totalCount = componentAnalysis.total;

      // Report native elements used instead of sb-ui
      for (const el of componentAnalysis.nativeWithoutSbUi.slice(0, 10)) {
        findings.push({
          findingId: this.generateFindingId(),
          severity: 'low',
          description: `Elemento HTML nativo <${el.tag}> usado en lugar de componente sb-ui`,
          pageUrl,
          recommendation: `Reemplazar <${el.tag}> con el componente sb-ui equivalente`,
          metadata: { element: el.tag, classes: el.classes }
        });
      }

      // Detect hardcoded colors (not using CSS tokens)
      const hardcodedColors = await page.evaluate(() => {
        const styles = Array.from(document.querySelectorAll('[style]'));
        const colorRegex = /#[0-9a-fA-F]{3,8}|rgb\(|rgba\(/;
        return styles
          .filter((el) => colorRegex.test(el.getAttribute('style') || ''))
          .map((el) => ({
            element: el.tagName.toLowerCase(),
            style: (el.getAttribute('style') || '').substring(0, 150)
          }));
      });

      if (hardcodedColors.length > 0) {
        findings.push({
          findingId: this.generateFindingId(),
          severity: 'medium',
          description: `Se detectaron ${hardcodedColors.length} colores codificados manualmente en lugar de CSS tokens (var(--sb-*))`,
          pageUrl,
          recommendation: 'Usar variables CSS del sistema de diseño: var(--sb-color-*)',
          metadata: { count: hardcodedColors.length, samples: hardcodedColors.slice(0, 5) }
        });
      }

      // Detect manual spacing (inline margin/padding)
      const manualSpacing = await page.evaluate(() => {
        const styles = Array.from(document.querySelectorAll('[style]'));
        const spacingRegex = /margin|padding/i;
        return styles.filter((el) => spacingRegex.test(el.getAttribute('style') || '')).length;
      });

      if (manualSpacing > 0) {
        findings.push({
          findingId: this.generateFindingId(),
          severity: 'low',
          description: `Se detectaron ${manualSpacing} elementos con espaciado manual (margin/padding inline)`,
          pageUrl,
          recommendation: 'Usar clases de espaciado del sistema de diseño en lugar de estilos inline',
          metadata: { count: manualSpacing }
        });
      }

      // Detect manual typography
      const manualTypography = await page.evaluate(() => {
        const styles = Array.from(document.querySelectorAll('[style]'));
        const typoRegex = /font-size|font-family|font-weight|line-height/i;
        return styles.filter((el) => typoRegex.test(el.getAttribute('style') || '')).length;
      });

      if (manualTypography > 0) {
        findings.push({
          findingId: this.generateFindingId(),
          severity: 'low',
          description: `Se detectaron ${manualTypography} elementos con tipografía manual`,
          pageUrl,
          recommendation: 'Usar clases tipográficas del sistema de diseño',
          metadata: { count: manualTypography }
        });
      }

      // Detect !important usage in stylesheets
      const importantCount = await page.evaluate(() => {
        let count = 0;
        for (const sheet of document.styleSheets) {
          try {
            for (const rule of sheet.cssRules) {
              if (rule.cssText && rule.cssText.includes('!important')) count++;
            }
          } catch {
            // Cross-origin stylesheets cannot be read
          }
        }
        return count;
      });

      if (importantCount > 0) {
        findings.push({
          findingId: this.generateFindingId(),
          severity: 'medium',
          description: `Se detectaron ${importantCount} declaraciones !important en hojas de estilo`,
          pageUrl,
          recommendation: 'Evitar !important; usar especificidad CSS adecuada o clases del sistema de diseño',
          metadata: { count: importantCount }
        });
      }

      // Detect inline styles
      const inlineStyleCount = await page.evaluate(() => {
        return document.querySelectorAll('[style]').length;
      });

      if (inlineStyleCount > 5) {
        findings.push({
          findingId: this.generateFindingId(),
          severity: 'low',
          description: `Se detectaron ${inlineStyleCount} elementos con estilos inline`,
          pageUrl,
          recommendation: 'Mover estilos inline a clases CSS del sistema de diseño',
          metadata: { count: inlineStyleCount }
        });
      }

      await page.close();
    } catch (error) {
      logger.warn('DesignSystemAgent: page navigation failed', {
        url: pageUrl,
        error: error.message
      });
    }

    return { findings, sbUiCount, totalCount };
  }

  /**
   * Build a summary including adoption percentage.
   * @param {Array<Object>} findings - All findings
   * @param {number} adoptionPercentage - Adoption percentage
   * @param {number} sbUiCount - Number of sb-ui components found
   * @param {number} totalCount - Total UI components found
   * @returns {Object} Summary object
   */
  buildSummary(findings, adoptionPercentage, sbUiCount, totalCount) {
    const bySeverity = { critical: 0, high: 0, medium: 0, low: 0, informative: 0 };
    for (const f of findings) {
      if (bySeverity[f.severity] !== undefined) {
        bySeverity[f.severity]++;
      }
    }
    return {
      totalFindings: findings.length,
      bySeverity,
      adoptionPercentage,
      sbUiComponents: sbUiCount,
      totalComponents: totalCount
    };
  }
}

module.exports = DesignSystemAgent;
