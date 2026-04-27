const { supabase } = require('../shared/database/supabase-client');
const { withRetry } = require('../shared/database/retry');

/**
 * Crea una nueva ejecución de auditoría con sus registros de agentes.
 * @param {string} baseDomain - Dominio base extraído de la URL
 * @param {string} targetUrl - URL objetivo completa
 * @param {Array<string>} agents - Lista de agentes solicitados
 * @returns {Promise<Object>} Registro de ejecución creado con agentResults
 */
const createExecution = async ({ baseDomain, targetUrl, agents }) => {
  return withRetry(async () => {
    // Upsert domain
    const { data: existingDomain } = await supabase
      .from('domains')
      .select('base_domain, execution_count')
      .eq('base_domain', baseDomain)
      .single();

    if (existingDomain) {
      await supabase
        .from('domains')
        .update({ last_seen: new Date().toISOString(), execution_count: existingDomain.execution_count + 1 })
        .eq('base_domain', baseDomain);
    } else {
      await supabase
        .from('domains')
        .insert({ base_domain: baseDomain, first_seen: new Date().toISOString(), last_seen: new Date().toISOString(), execution_count: 1 });
    }

    // Create execution
    const { data: execution, error: execError } = await supabase
      .from('executions')
      .insert({
        base_domain: baseDomain,
        target_url: targetUrl,
        status: 'running',
        agents_requested: agents
      })
      .select()
      .single();

    if (execError) throw new Error(execError.message);

    // Create agent_results
    const agentResults = [];
    for (const agent of agents) {
      const { data: ar, error: arError } = await supabase
        .from('agent_results')
        .insert({ execution_id: execution.id, agent_name: agent, status: 'pending' })
        .select('id, agent_name, status')
        .single();

      if (arError) throw new Error(arError.message);
      agentResults.push(ar);
    }

    return formatExecution(execution, agentResults, []);
  });
};

/**
 * Busca una ejecución por ID con sus agent_results y findings.
 * @param {string} id - UUID de la ejecución
 * @returns {Promise<Object|null>} Ejecución completa o null
 */
const findById = async (id) => {
  return withRetry(async () => {
    const { data: execution, error } = await supabase
      .from('executions')
      .select('*')
      .eq('id', id)
      .single();

    if (error || !execution) return null;

    const { data: agentRows } = await supabase
      .from('agent_results')
      .select('*')
      .eq('execution_id', id)
      .order('agent_name');

    const { data: findingRows } = await supabase
      .from('findings')
      .select('*, agent_results!inner(execution_id)')
      .eq('agent_results.execution_id', id)
      .order('finding_id');

    return formatExecution(execution, agentRows || [], findingRows || []);
  });
};

/**
 * Actualiza el estado de una ejecución.
 * @param {string} id - UUID de la ejecución
 * @param {string} status - Nuevo estado
 * @param {string|null} [completedAt=null] - Timestamp de finalización
 * @returns {Promise<Object>}
 */
const updateStatus = async (id, status, completedAt = null) => {
  return withRetry(async () => {
    const update = { status };
    if (completedAt) update.completed_at = completedAt;

    const { data, error } = await supabase
      .from('executions')
      .update(update)
      .eq('id', id)
      .select('id, status, completed_at')
      .single();

    if (error) throw new Error(error.message);
    return data;
  });
};

/**
 * Actualiza los resultados globales de una ejecución.
 * @param {string} id - UUID de la ejecución
 * @param {number|null} globalScore - Puntuación global
 * @param {Array<Object>} discoveredPages - Páginas descubiertas
 * @param {Object} techStack - Stack tecnológico
 * @param {Array<string>} screenshots - Capturas en base64
 * @returns {Promise<Object>}
 */
const updateResults = async (id, globalScore, discoveredPages, techStack, screenshots) => {
  return withRetry(async () => {
    const { data, error } = await supabase
      .from('executions')
      .update({
        global_score: globalScore,
        discovered_pages: discoveredPages,
        tech_stack: techStack,
        screenshots: screenshots
      })
      .eq('id', id)
      .select()
      .single();

    if (error) throw new Error(error.message);
    return data;
  });
};

/**
 * Formatea un registro de ejecución con sus agent_results y findings en camelCase.
 * @param {Object} execution - Fila de executions
 * @param {Array<Object>} agentRows - Filas de agent_results
 * @param {Array<Object>} findingRows - Filas de findings
 * @returns {Object}
 */
const formatExecution = (execution, agentRows, findingRows) => {
  const findingsByAgentResult = {};
  for (const f of findingRows) {
    const arId = f.agent_result_id;
    if (!findingsByAgentResult[arId]) findingsByAgentResult[arId] = [];
    findingsByAgentResult[arId].push({
      findingId: f.finding_id,
      severity: f.severity,
      description: f.description,
      pageUrl: f.page_url,
      recommendation: f.recommendation,
      metadata: f.metadata
    });
  }

  const agentResults = agentRows.map(ar => ({
    agentName: ar.agent_name,
    status: ar.status,
    agentScore: ar.agent_score ? Number(ar.agent_score) : null,
    findings: findingsByAgentResult[ar.id] || [],
    summary: ar.summary || {},
    errorMessage: ar.error_message || null
  }));

  return {
    id: execution.id,
    baseDomain: execution.base_domain,
    targetUrl: execution.target_url,
    status: execution.status,
    agentsRequested: execution.agents_requested,
    discoveredPages: execution.discovered_pages || [],
    techStack: execution.tech_stack || {},
    screenshots: execution.screenshots || [],
    globalScore: execution.global_score ? Number(execution.global_score) : null,
    agentResults,
    createdAt: execution.created_at,
    completedAt: execution.completed_at
  };
};

module.exports = { createExecution, findById, updateStatus, updateResults };
