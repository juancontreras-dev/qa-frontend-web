const { chromium } = require('playwright');
const { logger } = require('../shared/utils/logger');
const { supabase } = require('../shared/database/supabase-client');
const executionRepository = require('../executions/execution-repository');
const { createAgent } = require('./agent-factory');
const { calculateGlobalScore } = require('./score-calculator');

/**
 * Run a full audit execution with real Playwright browser.
 * @param {string} executionId - UUID of the execution to run
 * @returns {Promise<void>}
 */
const runExecution = async (executionId) => {
  let browser = null;
  try {
    const execution = await executionRepository.findById(executionId);
    if (!execution) {
      logger.error('Execution not found', { executionId });
      return;
    }

    // Launch real Chromium browser
    browser = await chromium.launch({ headless: true });
    const context = await browser.newContext({
      ignoreHTTPSErrors: true,
      viewport: { width: 1280, height: 720 }
    });

    // Phase 1: Discover pages
    const pages = [];
    const screenshots = [];
    let techStack = {};

    try {
      const page = await context.newPage();
      await page.goto(execution.targetUrl, { waitUntil: 'networkidle', timeout: 30000 });
      const title = await page.title();
      const screenshot = await page.screenshot({ type: 'png' });
      const screenshotBase64 = screenshot.toString('base64');

      pages.push({ url: execution.targetUrl, title, screenshotBase64 });
      screenshots.push(screenshotBase64);

      // Discover same-domain links
      const targetHost = new URL(execution.targetUrl).hostname;
      const links = await page.evaluate(() =>
        Array.from(document.querySelectorAll('a[href]')).map(a => a.href).filter(h => h.startsWith('http'))
      );
      const sameHostLinks = [...new Set(links.filter(l => {
        try { return new URL(l).hostname === targetHost; } catch { return false; }
      }))].slice(0, 9);

      for (const link of sameHostLinks) {
        if (pages.length >= 10) break;
        try {
          await page.goto(link, { waitUntil: 'networkidle', timeout: 15000 });
          const t = await page.title();
          const s = await page.screenshot({ type: 'png' });
          const sb64 = s.toString('base64');
          pages.push({ url: link, title: t, screenshotBase64: sb64 });
          screenshots.push(sb64);
        } catch (e) {
          logger.warn('Page crawl failed, skipping', { url: link, error: e.message });
        }
      }

      // Detect tech stack
      techStack = await page.evaluate(() => {
        const scripts = Array.from(document.querySelectorAll('script[src]')).map(s => s.src);
        const frameworks = [];
        if (scripts.some(s => /react/i.test(s))) frameworks.push('React');
        if (scripts.some(s => /angular/i.test(s))) frameworks.push('Angular');
        if (scripts.some(s => /vue/i.test(s))) frameworks.push('Vue');
        const meta = document.querySelector('meta[name="generator"]');
        if (meta) frameworks.push(meta.content);
        return { frameworks, libraries: [], server: [] };
      });

      await page.close();
    } catch (crawlErr) {
      logger.error('Crawl failed', { executionId, error: crawlErr.message });
      pages.push({ url: execution.targetUrl, title: '', screenshotBase64: null });
    }

    // Phase 2: Dispatch agents in parallel
    const agentResults = await dispatchAgents(executionId, execution.agentsRequested, pages, context);

    // Phase 3: Calculate global score
    const scores = agentResults.filter(r => r.agentScore !== null).map(r => r.agentScore);
    const globalScore = calculateGlobalScore(scores);

    // Phase 4: Persist results
    const discoveredPages = pages.map(p => ({ url: p.url, title: p.title }));
    await executionRepository.updateResults(executionId, globalScore, discoveredPages, techStack, screenshots);
    await executionRepository.updateStatus(executionId, 'completed', new Date().toISOString());

    logger.info('Execution completed', { executionId, globalScore, pagesFound: pages.length });
  } catch (error) {
    logger.error('Execution failed', { executionId, error: error.message });
    try {
      await executionRepository.updateStatus(executionId, 'failed', new Date().toISOString());
    } catch (e) {
      logger.error('Failed to mark execution as failed', { executionId });
    }
  } finally {
    if (browser) await browser.close();
  }
};

/**
 * Dispatch agents in parallel using Promise.allSettled.
 * @param {string} executionId
 * @param {string[]} agentNames
 * @param {Array<Object>} pages
 * @param {import('playwright').BrowserContext} browserContext
 * @returns {Promise<Array<Object>>}
 */
const dispatchAgents = async (executionId, agentNames, pages, browserContext) => {
  const results = await Promise.allSettled(
    agentNames.map(async (agentName) => {
      await updateAgentStatus(executionId, agentName, 'running');

      try {
        const agent = createAgent(agentName);
        const result = await agent.analyze(pages, browserContext);

        await updateAgentStatus(executionId, agentName, 'completed', {
          agent_score: result.agentScore,
          summary: result.summary || {}
        });

        // Persist findings
        if (result.findings && result.findings.length > 0) {
          const { data: arData } = await supabase
            .from('agent_results')
            .select('id')
            .eq('execution_id', executionId)
            .eq('agent_name', agentName)
            .single();

          if (arData) {
            const findingRows = result.findings.map(f => ({
              agent_result_id: arData.id,
              finding_id: f.findingId,
              severity: f.severity,
              description: f.description,
              page_url: f.pageUrl || null,
              recommendation: f.recommendation || null,
              metadata: f.metadata || {}
            }));
            await supabase.from('findings').insert(findingRows);
          }
        }

        return { agentName, status: 'completed', agentScore: result.agentScore, findings: result.findings || [] };
      } catch (error) {
        logger.error('Agent failed', { executionId, agentName, error: error.message });
        await updateAgentStatus(executionId, agentName, 'failed', { error_message: error.message });
        return { agentName, status: 'failed', agentScore: null, findings: [], errorMessage: error.message };
      }
    })
  );

  return results.map((r, i) => r.status === 'fulfilled' ? r.value : {
    agentName: agentNames[i], status: 'failed', agentScore: null, findings: [], errorMessage: r.reason?.message
  });
};

/**
 * Update agent_results status in Supabase.
 * @param {string} executionId
 * @param {string} agentName
 * @param {string} status
 * @param {Object} [extra={}]
 */
const updateAgentStatus = async (executionId, agentName, status, extra = {}) => {
  const update = { status, ...extra };
  if (status === 'running') update.started_at = new Date().toISOString();
  if (status === 'completed' || status === 'failed') update.completed_at = new Date().toISOString();

  await supabase
    .from('agent_results')
    .update(update)
    .eq('execution_id', executionId)
    .eq('agent_name', agentName);
};

module.exports = { runExecution };
