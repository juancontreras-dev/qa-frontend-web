const { supabase } = require('../shared/database/supabase-client');
const { withRetry } = require('../shared/database/retry');

/**
 * Obtiene todos los dominios auditados.
 * @returns {Promise<Array<Object>>}
 */
const findAll = async () => {
  return withRetry(async () => {
    const { data, error } = await supabase
      .from('domains')
      .select('*')
      .order('last_seen', { ascending: false });

    if (error) throw new Error(error.message);
    return (data || []).map(formatDomain);
  });
};

/**
 * Busca un dominio por su base_domain.
 * @param {string} baseDomain
 * @returns {Promise<Object|null>}
 */
const findByDomain = async (baseDomain) => {
  return withRetry(async () => {
    const { data, error } = await supabase
      .from('domains')
      .select('*')
      .eq('base_domain', baseDomain)
      .single();

    if (error || !data) return null;
    return formatDomain(data);
  });
};

/**
 * Obtiene ejecuciones de un dominio con paginación.
 * @param {string} baseDomain
 * @param {number} limit
 * @param {number} offset
 * @returns {Promise<{rows: Array, total: number}>}
 */
const getExecutionsByDomain = async (baseDomain, limit, offset) => {
  return withRetry(async () => {
    const { count } = await supabase
      .from('executions')
      .select('id', { count: 'exact', head: true })
      .eq('base_domain', baseDomain);

    const { data, error } = await supabase
      .from('executions')
      .select('id, target_url, status, agents_requested, global_score, created_at')
      .eq('base_domain', baseDomain)
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (error) throw new Error(error.message);

    return {
      rows: (data || []).map(row => ({
        id: row.id,
        targetUrl: row.target_url,
        status: row.status,
        agentsRequested: row.agents_requested,
        globalScore: row.global_score ? Number(row.global_score) : null,
        totalFindings: 0,
        createdAt: row.created_at
      })),
      total: count || 0
    };
  });
};

/**
 * Obtiene datos agregados del dashboard para un dominio.
 * @param {string} baseDomain
 * @returns {Promise<Object>}
 */
const getDashboardData = async (baseDomain) => {
  return withRetry(async () => {
    const { data: completedExecs } = await supabase
      .from('executions')
      .select('id, global_score, created_at')
      .eq('base_domain', baseDomain)
      .eq('status', 'completed')
      .order('created_at', { ascending: true });

    const execs = completedExecs || [];

    // Score evolution
    const scoreEvolution = execs.map(e => ({
      date: e.created_at.split('T')[0],
      globalScore: e.global_score ? Number(e.global_score) : 0
    }));

    // Key metrics
    const scores = execs.map(e => Number(e.global_score)).filter(s => s > 0);
    const keyMetrics = {
      averageScore: scores.length ? Math.round((scores.reduce((a, b) => a + b, 0) / scores.length) * 100) / 100 : null,
      bestScore: scores.length ? Math.max(...scores) : null,
      worstScore: scores.length ? Math.min(...scores) : null,
      totalExecutions: execs.length
    };

    // Score comparison (2 most recent)
    const recent = [...execs].reverse();
    const scoreComparison = {
      currentScore: recent[0] ? Number(recent[0].global_score) : null,
      previousScore: recent[1] ? Number(recent[1].global_score) : null
    };

    // Latest agent scores
    let latestAgentScores = {};
    if (recent[0]) {
      const { data: agentResults } = await supabase
        .from('agent_results')
        .select('agent_name, agent_score')
        .eq('execution_id', recent[0].id)
        .eq('status', 'completed');

      for (const ar of (agentResults || [])) {
        latestAgentScores[ar.agent_name] = ar.agent_score ? Number(ar.agent_score) : null;
      }
    }

    // Issue trends (last 5)
    const last5 = recent.slice(0, 5);
    const issueTrends = [];
    for (const exec of last5) {
      const { data: findings } = await supabase
        .from('findings')
        .select('severity, agent_results!inner(execution_id)')
        .eq('agent_results.execution_id', exec.id);

      const counts = { critical: 0, high: 0, medium: 0, low: 0, informative: 0 };
      for (const f of (findings || [])) {
        if (f.severity in counts) counts[f.severity]++;
      }
      issueTrends.push({ date: exec.created_at.split('T')[0], ...counts });
    }

    return { baseDomain, keyMetrics, scoreEvolution, latestAgentScores, scoreComparison, issueTrends };
  });
};

/**
 * Formatea un dominio a camelCase.
 * @param {Object} row
 * @returns {Object}
 */
const formatDomain = (row) => ({
  baseDomain: row.base_domain,
  firstSeen: row.first_seen,
  lastSeen: row.last_seen,
  executionCount: row.execution_count
});

module.exports = { findAll, findByDomain, getExecutionsByDomain, getDashboardData };
