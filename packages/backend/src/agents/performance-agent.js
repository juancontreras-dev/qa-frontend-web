const BaseAgent = require('./base-agent');
const { logger } = require('../shared/utils/logger');

/**
 * Umbrales de Core Web Vitals según Google.
 * @type {Record<string, { pass: number, warn: number, unit: string, label: string }>}
 */
const WEB_VITALS_THRESHOLDS = {
  LCP: { pass: 2.5, warn: 4.0, unit: 's', label: 'Largest Contentful Paint' },
  CLS: { pass: 0.1, warn: 0.25, unit: '', label: 'Cumulative Layout Shift' },
  FCP: { pass: 1.8, warn: 3.0, unit: 's', label: 'First Contentful Paint' },
  TTI: { pass: 3.8, warn: 7.3, unit: 's', label: 'Time to Interactive' }
};

/**
 * Clasifica un valor de Core Web Vital según los umbrales de Google.
 * @param {string} metric - Nombre de la métrica
 * @param {number} value - Valor medido
 * @returns {'PASS'|'WARN'|'FAIL'}
 */
const classifyWebVital = (metric, value) => {
  const threshold = WEB_VITALS_THRESHOLDS[metric];
  if (!threshold) return 'FAIL';
  if (value <= threshold.pass) return 'PASS';
  if (value <= threshold.warn) return 'WARN';
  return 'FAIL';
};

/**
 * Performance Agent — mide Core Web Vitals usando Lighthouse real.
 * Ejecuta Lighthouse en modo rendimiento por página, extrae LCP, CLS, FCP, TTI,
 * clasifica métricas según umbrales de Google e identifica los 5 recursos más pesados.
 * Prefijo: PERF-
 */
class PerformanceAgent extends BaseAgent {
  constructor() {
    super('performance', 'PERF');
  }

  /**
   * Analiza las páginas descubiertas evaluando rendimiento con Lighthouse.
   * @param {Array<{url: string, title: string}>} pages - Páginas descubiertas
   * @param {import('playwright').BrowserContext} browserContext - Contexto Playwright
   * @returns {Promise<{agentScore: number, findings: Array, summary: Object}>}
   */
  async analyze(pages, browserContext) {
    const findings = [];
    const pageMetrics = [];
    const lighthouseScores = [];

    for (const page of pages) {
      try {
        const result = await this._analyzePage(page, browserContext, findings);
        if (result) {
          pageMetrics.push(result);
          if (result.lighthouseScore !== null) {
            lighthouseScores.push(result.lighthouseScore);
          }
        }
      } catch (err) {
        logger.warn('PerformanceAgent: page analysis failed', {
          url: page.url,
          error: err.message
        });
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
      pageMetrics,
      lighthouseAvgScore: Math.round(avgLighthouse * 100) / 100
    };

    return { agentScore, findings, summary };
  }

  /**
   * Analiza una página individual con Lighthouse.
   * @param {{url: string, title: string}} pageInfo - Página a analizar
   * @param {import('playwright').BrowserContext} browserContext - Contexto Playwright
   * @param {Array} findings - Array donde se agregan los hallazgos
   * @returns {Promise<Object|null>} Métricas de la página
   */
  async _analyzePage(pageInfo, browserContext, findings) {
    const pageUrl = pageInfo.url;
    let lighthouseScore = null;
    const vitals = {};

    // Ejecutar Lighthouse real
    try {
      const lhResult = await this._runLighthouse(pageUrl);

      if (lhResult) {
        lighthouseScore = (lhResult.categories?.performance?.score || 0) * 100;

        const audits = lhResult.audits || {};

        if (audits['largest-contentful-paint']?.numericValue) {
          vitals.LCP = audits['largest-contentful-paint'].numericValue / 1000;
        }
        if (audits['cumulative-layout-shift']?.numericValue !== undefined) {
          vitals.CLS = audits['cumulative-layout-shift'].numericValue;
        }
        if (audits['first-contentful-paint']?.numericValue) {
          vitals.FCP = audits['first-contentful-paint'].numericValue / 1000;
        }
        if (audits['interactive']?.numericValue) {
          vitals.TTI = audits['interactive'].numericValue / 1000;
        }

        logger.info('Lighthouse performance audit completed', {
          pageUrl,
          lighthouseScore,
          vitals
        });
      }
    } catch (lhErr) {
      logger.warn('Lighthouse performance audit failed, falling back to browser metrics', {
        pageUrl,
        error: lhErr.message
      });

      // Fallback: usar métricas del navegador si Lighthouse falla
      if (browserContext) {
        try {
          const fallbackVitals = await this._getBrowserMetrics(pageUrl, browserContext);
          Object.assign(vitals, fallbackVitals);
        } catch (fbErr) {
          logger.warn('Browser metrics fallback also failed', { pageUrl, error: fbErr.message });
        }
      }
    }

    // Generar hallazgos por cada métrica
    for (const [metric, value] of Object.entries(vitals)) {
      const classification = classifyWebVital(metric, value);
      const threshold = WEB_VITALS_THRESHOLDS[metric];

      if (classification === 'FAIL') {
        findings.push({
          findingId: this.generateFindingId(),
          severity: 'high',
          description: `${threshold.label} (${metric}) = ${value.toFixed(2)}${threshold.unit} — FAIL (umbral: ≤${threshold.pass}${threshold.unit})`,
          pageUrl,
          recommendation: `Optimizar ${threshold.label} para alcanzar ≤${threshold.pass}${threshold.unit}`,
          metadata: { type: 'webVital', metric, value, classification, threshold: threshold.pass }
        });
      } else if (classification === 'WARN') {
        findings.push({
          findingId: this.generateFindingId(),
          severity: 'medium',
          description: `${threshold.label} (${metric}) = ${value.toFixed(2)}${threshold.unit} — WARN (umbral: ≤${threshold.pass}${threshold.unit})`,
          pageUrl,
          recommendation: `Mejorar ${threshold.label} para alcanzar ≤${threshold.pass}${threshold.unit}`,
          metadata: { type: 'webVital', metric, value, classification, threshold: threshold.pass }
        });
      }
    }

    // Top 5 recursos pesados (via Playwright)
    if (browserContext) {
      try {
        const heavyResources = await this._findHeavyResources(pageUrl, browserContext);
        for (const resource of heavyResources) {
          findings.push({
            findingId: this.generateFindingId(),
            severity: 'low',
            description: `Recurso pesado (${(resource.size / 1024).toFixed(0)}KB): ${resource.url}`,
            pageUrl,
            recommendation: 'Optimizar o comprimir el recurso para reducir su tamaño',
            metadata: { type: 'heavyResource', resourceUrl: resource.url, resourceSize: resource.size }
          });
        }
      } catch (resErr) {
        logger.warn('Failed to analyze heavy resources', { pageUrl, error: resErr.message });
      }
    }

    return {
      pageUrl,
      lighthouseScore,
      vitals,
      classifications: Object.fromEntries(
        Object.entries(vitals).map(([m, v]) => [m, classifyWebVital(m, v)])
      )
    };
  }

  /**
   * Ejecuta Lighthouse en modo rendimiento contra una URL.
   * @param {string} url - URL a auditar
   * @returns {Promise<Object|null>} Resultado de Lighthouse (lhr)
   */
  async _runLighthouse(url) {
    const { runLighthouse } = require('../shared/utils/run-lighthouse');
    return runLighthouse(url, { onlyCategories: ['performance'] });
  }

  /**
   * Fallback: obtiene métricas básicas del navegador via Playwright.
   * @param {string} pageUrl - URL de la página
   * @param {import('playwright').BrowserContext} browserContext
   * @returns {Promise<Object>} Métricas parciales
   */
  async _getBrowserMetrics(pageUrl, browserContext) {
    const page = await browserContext.newPage();
    await page.goto(pageUrl, { waitUntil: 'networkidle', timeout: 30000 });

    const metrics = await page.evaluate(() => {
      const nav = performance.getEntriesByType('navigation')[0] || {};
      const paintEntries = performance.getEntriesByType('paint');
      const fcp = paintEntries.find(e => e.name === 'first-contentful-paint');
      return {
        FCP: fcp ? fcp.startTime / 1000 : null,
        TTI: nav.domInteractive ? nav.domInteractive / 1000 : null
      };
    });

    await page.close();

    const result = {};
    if (metrics.FCP !== null) result.FCP = metrics.FCP;
    if (metrics.TTI !== null) result.TTI = metrics.TTI;
    return result;
  }

  /**
   * Identifica los 5 recursos más pesados de una página.
   * @param {string} pageUrl - URL de la página
   * @param {import('playwright').BrowserContext} browserContext
   * @returns {Promise<Array<{url: string, size: number}>>}
   */
  async _findHeavyResources(pageUrl, browserContext) {
    const page = await browserContext.newPage();
    await page.goto(pageUrl, { waitUntil: 'networkidle', timeout: 30000 });

    const resources = await page.evaluate(() => {
      return performance.getEntriesByType('resource')
        .filter(e => e.transferSize > 512000)
        .sort((a, b) => b.transferSize - a.transferSize)
        .slice(0, 5)
        .map(e => ({ url: e.name, size: e.transferSize, type: e.initiatorType }));
    });

    await page.close();
    return resources;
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

module.exports = PerformanceAgent;
module.exports.classifyWebVital = classifyWebVital;
module.exports.WEB_VITALS_THRESHOLDS = WEB_VITALS_THRESHOLDS;
