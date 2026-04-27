const { execSync } = require('child_process');
const { logger } = require('./logger');

/**
 * Encuentra el ejecutable de Chromium instalado por Playwright.
 * @returns {string} Ruta al ejecutable de Chromium
 */
const getChromiumPath = () => {
  try {
    const { chromium } = require('playwright');
    return chromium.executablePath();
  } catch {
    return null;
  }
};

/**
 * Ejecuta Lighthouse contra una URL usando el Chromium de Playwright.
 * Lanza un proceso Chrome con CDP y conecta Lighthouse a él.
 * @param {string} url - URL a auditar
 * @param {Object} [options={}] - Opciones de Lighthouse
 * @param {string[]} [options.onlyCategories] - Categorías a auditar (e.g. ['performance', 'accessibility'])
 * @returns {Promise<Object|null>} Lighthouse Result (lhr) o null si falla
 */
const runLighthouse = async (url, options = {}) => {
  const lighthouse = require('lighthouse').default;
  const chromeLauncher = require('chrome-launcher');

  let chrome = null;

  try {
    const chromePath = getChromiumPath();

    chrome = await chromeLauncher.launch({
      chromePath: chromePath || undefined,
      chromeFlags: [
        '--headless',
        '--no-sandbox',
        '--disable-gpu',
        '--ignore-certificate-errors'
      ]
    });

    const lhOptions = {
      port: chrome.port,
      output: 'json',
      onlyCategories: options.onlyCategories || ['performance'],
      formFactor: 'desktop',
      screenEmulation: { disabled: true },
      throttling: {
        rttMs: 40,
        throughputKbps: 10240,
        cpuSlowdownMultiplier: 1
      }
    };

    const result = await lighthouse(url, lhOptions);

    logger.info('Lighthouse audit completed', {
      url,
      categories: options.onlyCategories,
      scores: Object.fromEntries(
        Object.entries(result?.lhr?.categories || {}).map(([k, v]) => [k, v.score])
      )
    });

    return result?.lhr || null;
  } catch (err) {
    logger.error('Lighthouse execution failed', { url, error: err.message });
    return null;
  } finally {
    if (chrome) {
      await chrome.kill();
    }
  }
};

module.exports = { runLighthouse, getChromiumPath };
