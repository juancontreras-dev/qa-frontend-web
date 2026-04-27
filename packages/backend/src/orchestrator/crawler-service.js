const { logger } = require('../shared/utils/logger');

/**
 * Crawl a target site to discover pages, capture screenshots, and detect tech stack.
 * Uses MCP Playwright for real browser navigation.
 * @param {string} targetUrl - The target URL to crawl
 * @param {Object} [browserContext] - MCP Playwright browser context
 * @param {Object} [options] - Crawl options
 * @param {number} [options.minPages=5] - Minimum pages to discover
 * @param {number} [options.maxPages=10] - Maximum pages to discover
 * @returns {Promise<{ pages: Array<Object>, techStack: Object, screenshots: Array<string> }>}
 */
const crawlSite = async (targetUrl, browserContext, options = {}) => {
  const { minPages = 5, maxPages = 10 } = options;
  const pages = [];
  const screenshots = [];
  const visited = new Set();
  const techStack = { frameworks: [], server: [], libraries: [] };

  try {
    const baseDomain = new URL(targetUrl).origin;

    // Add the target URL as the first page
    const mainPage = await visitPage(targetUrl, browserContext);
    if (mainPage) {
      pages.push(mainPage);
      visited.add(targetUrl);
      if (mainPage.screenshotBase64) {
        screenshots.push(mainPage.screenshotBase64);
      }
    }

    // Discover links from the main page
    const discoveredLinks = await discoverLinks(targetUrl, baseDomain, browserContext);

    // Visit discovered pages up to maxPages
    for (const link of discoveredLinks) {
      if (pages.length >= maxPages) break;
      if (visited.has(link)) continue;

      visited.add(link);
      try {
        const pageInfo = await visitPage(link, browserContext);
        if (pageInfo) {
          pages.push(pageInfo);
          if (pageInfo.screenshotBase64) {
            screenshots.push(pageInfo.screenshotBase64);
          }
        }
      } catch (error) {
        logger.warn('Failed to visit page during crawl', {
          url: link,
          error: error.message
        });
      }
    }

    // Detect tech stack from the main page
    const detectedStack = await detectTechStack(targetUrl, browserContext);
    Object.assign(techStack, detectedStack);

  } catch (error) {
    logger.error('Crawl failed', { targetUrl, error: error.message });
  }

  return { pages, techStack, screenshots };
};

/**
 * Visit a single page and capture its info.
 * @param {string} url - Page URL
 * @param {Object} [browserContext] - MCP Playwright browser context
 * @returns {Promise<Object|null>} Page info or null on failure
 */
const visitPage = async (url, browserContext) => {
  try {
    if (!browserContext) {
      return { url, title: url, screenshotBase64: null };
    }

    const page = await browserContext.newPage();
    await page.goto(url, { waitUntil: 'networkidle', timeout: 30000 });
    const title = await page.title();
    let screenshotBase64 = null;

    try {
      const buffer = await page.screenshot({ fullPage: false });
      screenshotBase64 = buffer.toString('base64');
    } catch (screenshotError) {
      logger.warn('Screenshot capture failed', { url, error: screenshotError.message });
    }

    await page.close();
    return { url, title, screenshotBase64 };
  } catch (error) {
    logger.warn('Page visit failed', { url, error: error.message });
    return null;
  }
};

/**
 * Discover links on a page that belong to the same base domain.
 * @param {string} pageUrl - URL of the page to extract links from
 * @param {string} baseDomain - Base domain origin to filter links
 * @param {Object} [browserContext] - MCP Playwright browser context
 * @returns {Promise<string[]>} Array of discovered same-domain URLs
 */
const discoverLinks = async (pageUrl, baseDomain, browserContext) => {
  try {
    if (!browserContext) return [];

    const page = await browserContext.newPage();
    await page.goto(pageUrl, { waitUntil: 'networkidle', timeout: 30000 });

    const links = await page.evaluate((origin) => {
      const anchors = Array.from(document.querySelectorAll('a[href]'));
      return anchors
        .map((a) => {
          try {
            return new URL(a.href, window.location.origin).href;
          } catch {
            return null;
          }
        })
        .filter((href) => href && href.startsWith(origin) && !href.includes('#'));
    }, baseDomain);

    await page.close();
    return [...new Set(links)];
  } catch (error) {
    logger.warn('Link discovery failed', { pageUrl, error: error.message });
    return [];
  }
};

/**
 * Detect the technology stack of a target URL.
 * @param {string} targetUrl - URL to analyze
 * @param {Object} [browserContext] - MCP Playwright browser context
 * @returns {Promise<Object>} Detected tech stack
 */
const detectTechStack = async (targetUrl, browserContext) => {
  const stack = { frameworks: [], server: [], libraries: [] };

  try {
    if (!browserContext) return stack;

    const page = await browserContext.newPage();
    const response = await page.goto(targetUrl, { waitUntil: 'networkidle', timeout: 30000 });

    // Check server headers
    const headers = response ? response.headers() : {};
    if (headers['server']) {
      stack.server.push(headers['server']);
    }
    if (headers['x-powered-by']) {
      stack.server.push(headers['x-powered-by']);
    }

    // Detect frameworks from page content
    const detected = await page.evaluate(() => {
      const result = { frameworks: [], libraries: [] };
      if (window.React || document.querySelector('[data-reactroot]')) result.frameworks.push('React');
      if (window.angular || document.querySelector('[ng-version]')) result.frameworks.push('Angular');
      if (window.Vue) result.frameworks.push('Vue');
      if (window.jQuery || window.$) result.libraries.push('jQuery');

      const metaGenerator = document.querySelector('meta[name="generator"]');
      if (metaGenerator) result.frameworks.push(metaGenerator.content);

      return result;
    });

    stack.frameworks.push(...detected.frameworks);
    stack.libraries.push(...detected.libraries);

    await page.close();
  } catch (error) {
    logger.warn('Tech stack detection failed', { targetUrl, error: error.message });
  }

  return stack;
};

module.exports = { crawlSite };
