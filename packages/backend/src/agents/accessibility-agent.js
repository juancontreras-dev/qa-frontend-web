const BaseAgent = require('./base-agent');
const { logger } = require('../shared/utils/logger');

/**
 * Accessibility Agent — evalúa cumplimiento WCAG usando Lighthouse + checks DOM.
 * Ejecuta Lighthouse en modo accesibilidad por página y complementa con
 * verificaciones DOM directas: alt faltantes, botones sin nombre, labels, viewport.
 * Prefijo: AC-
 */
class AccessibilityAgent extends BaseAgent {
  constructor() {
    super('accessibility', 'AC');
  }

  /**
   * Analiza las páginas descubiertas evaluando accesibilidad.
   * @param {Array<{url: string, title: string}>} pages - Páginas descubiertas
   * @param {import('playwright').BrowserContext} browserContext - Contexto Playwright
   * @returns {Promise<{agentScore: number, findings: Array, summary: Object}>}
   */
  async analyze(pages, browserContext) {
    const findings = [];
    const lighthouseScores = [];

    for (const page of pages) {
      try {
        const lhScore = await this._analyzePage(page, browserContext, findings);
        if (lhScore !== null) lighthouseScores.push(lhScore);
      } catch (err) {
        logger.warn('AccessibilityAgent: page analysis failed', { url: page.url, error: err.message });
      }
    }

    const penaltyScore = this.calculateScore(findings);
    const avgLighthouse = lighthouseScores.length > 0
      ? lighthouseScores.reduce((a, b) => a + b, 0) / lighthouseScores.length
      : 100;
    const agentScore = Math.round(((penaltyScore + avgLighthouse) / 2) * 100) / 100;

    const summary = {
      totalFindings: findings.length,
      bySeverity: this._countBySeverity(findings),
      lighthouseAvgScore: Math.round(avgLighthouse * 100) / 100
    };

    return { agentScore, findings, summary };
  }

  /**
   * Analiza una página: Lighthouse accesibilidad + checks DOM.
   * @param {{url: string}} page
   * @param {import('playwright').BrowserContext} browserContext
   * @param {Array} findings
   * @returns {Promise<number|null>} Lighthouse accessibility score (0-100)
   */
  async _analyzePage(page, browserContext, findings) {
    const pageUrl = page.url;
    let lighthouseScore = null;

    // 1. Ejecutar Lighthouse accesibilidad
    try {
      const lhResult = await this._runLighthouse(pageUrl);
      if (lhResult) {
        lighthouseScore = (lhResult.categories?.accessibility?.score || 0) * 100;
        logger.info('Lighthouse accessibility audit completed', { pageUrl, lighthouseScore });

        // Extraer hallazgos de Lighthouse
        const audits = lhResult.audits || {};
        this._processLighthouseAudits(audits, pageUrl, findings);
      }
    } catch (lhErr) {
      logger.warn('Lighthouse accessibility audit failed', { pageUrl, error: lhErr.message });
    }

    // 2. Checks DOM directos via Playwright
    if (browserContext) {
      try {
        await this._runDomChecks(pageUrl, browserContext, findings);
      } catch (domErr) {
        logger.warn('DOM accessibility checks failed', { pageUrl, error: domErr.message });
      }
    }

    return lighthouseScore;
  }

  /**
   * Ejecuta Lighthouse en modo accesibilidad.
   * @param {string} url
   * @returns {Promise<Object|null>}
   */
  async _runLighthouse(url) {
    const { runLighthouse } = require('../shared/utils/run-lighthouse');
    return runLighthouse(url, { onlyCategories: ['accessibility'] });
  }

  /**
   * Procesa auditorías de Lighthouse para extraer hallazgos de accesibilidad.
   * @param {Object} audits - Auditorías de Lighthouse
   * @param {string} pageUrl
   * @param {Array} findings
   */
  _processLighthouseAudits(audits, pageUrl, findings) {
    // Contraste de color
    if (audits['color-contrast'] && audits['color-contrast'].score === 0) {
      const items = audits['color-contrast'].details?.items || [];
      for (const item of items.slice(0, 5)) {
        findings.push({
          findingId: this.generateFindingId(),
          severity: 'high',
          description: `Contraste de color insuficiente: ${item.node?.snippet || 'elemento desconocido'}`,
          pageUrl,
          recommendation: 'Ajustar colores para cumplir ratio mínimo WCAG AA (4.5:1)',
          metadata: { type: 'insufficientContrast', source: 'lighthouse' }
        });
      }
    }

    // Imágenes sin alt (desde Lighthouse)
    if (audits['image-alt'] && audits['image-alt'].score === 0) {
      const items = audits['image-alt'].details?.items || [];
      for (const item of items.slice(0, 5)) {
        findings.push({
          findingId: this.generateFindingId(),
          severity: 'high',
          description: `Imagen sin alt (Lighthouse): ${item.node?.snippet || 'imagen'}`,
          pageUrl,
          recommendation: 'Agregar atributo alt descriptivo',
          metadata: { type: 'missingAlt', source: 'lighthouse' }
        });
      }
    }

    // Labels faltantes (desde Lighthouse)
    if (audits['label'] && audits['label'].score === 0) {
      const items = audits['label'].details?.items || [];
      for (const item of items.slice(0, 5)) {
        findings.push({
          findingId: this.generateFindingId(),
          severity: 'medium',
          description: `Campo sin label (Lighthouse): ${item.node?.snippet || 'campo'}`,
          pageUrl,
          recommendation: 'Asociar una etiqueta <label> al campo',
          metadata: { type: 'missingLabel', source: 'lighthouse' }
        });
      }
    }
  }

  /**
   * Ejecuta verificaciones DOM directas via Playwright.
   * @param {string} pageUrl
   * @param {import('playwright').BrowserContext} browserContext
   * @param {Array} findings
   */
  async _runDomChecks(pageUrl, browserContext, findings) {
    const pwPage = await browserContext.newPage();
    await pwPage.goto(pageUrl, { waitUntil: 'networkidle', timeout: 30000 });

    // Botones sin nombre accesible
    const unnamedButtons = await pwPage.evaluate(() => {
      return Array.from(document.querySelectorAll('button'))
        .filter(btn => !btn.textContent.trim() && !btn.getAttribute('aria-label') && !btn.getAttribute('title'))
        .map(btn => btn.outerHTML.substring(0, 100));
    });
    for (const btn of unnamedButtons) {
      findings.push({
        findingId: this.generateFindingId(),
        severity: 'high',
        description: `Botón sin nombre accesible: ${btn}`,
        pageUrl,
        recommendation: 'Agregar texto, aria-label o title al botón',
        metadata: { type: 'unnamedButton', source: 'dom' }
      });
    }

    // Viewport restrictivo
    const viewportIssue = await pwPage.evaluate(() => {
      const meta = document.querySelector('meta[name="viewport"]');
      if (!meta) return 'missing';
      const content = meta.getAttribute('content') || '';
      if (content.includes('user-scalable=no') || content.includes('maximum-scale=1')) return 'restrictive';
      return null;
    });
    if (viewportIssue) {
      findings.push({
        findingId: this.generateFindingId(),
        severity: 'medium',
        description: viewportIssue === 'missing' ? 'Meta viewport faltante' : 'Meta viewport restringe el zoom',
        pageUrl,
        recommendation: viewportIssue === 'missing'
          ? 'Agregar <meta name="viewport" content="width=device-width, initial-scale=1">'
          : 'Eliminar user-scalable=no y maximum-scale=1',
        metadata: { type: 'viewport', issue: viewportIssue, source: 'dom' }
      });
    }

    await pwPage.close();
  }

  /**
   * Cuenta hallazgos por severidad.
   * @param {Array} findings
   * @returns {Object}
   */
  _countBySeverity(findings) {
    const counts = { critical: 0, high: 0, medium: 0, low: 0, informative: 0 };
    for (const f of findings) {
      if (counts[f.severity] !== undefined) counts[f.severity]++;
    }
    return counts;
  }
}

module.exports = AccessibilityAgent;
