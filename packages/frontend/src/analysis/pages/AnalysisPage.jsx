import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import UrlInput from '../components/UrlInput.jsx';
import AgentSelector, { loadSelection } from '../components/AgentSelector.jsx';
import ExecutionProgress from '../components/ExecutionProgress.jsx';
import useStartExecution from '../hooks/useStartExecution.js';
import useExecutionStatus from '../hooks/useExecutionStatus.js';
import { validateUrl } from '../schemas/url-validation.js';

/**
 * Página principal de análisis.
 * Compone UrlInput + AgentSelector + ExecutionProgress.
 * Navega a /executions/:id al completar la ejecución.
 * @returns {React.ReactElement} Página de análisis
 */
const AnalysisPage = () => {
  const navigate = useNavigate();
  const [url, setUrl] = useState('');
  const [selectedAgents, setSelectedAgents] = useState(loadSelection);
  const [executionId, setExecutionId] = useState(null);

  const startMutation = useStartExecution();
  const { data: statusData } = useExecutionStatus(executionId);

  const execution = statusData?.data;
  const isRunning = !!executionId && execution?.status === 'running';

  useEffect(() => {
    if (execution?.status === 'completed') {
      navigate(`/executions/${executionId}`);
    }
  }, [execution?.status, executionId, navigate]);

  /**
   * Inicia la ejecución de auditoría con la URL y agentes seleccionados.
   */
  const handleStart = () => {
    const validation = validateUrl(url);
    if (!validation.success || selectedAgents.length === 0) return;

    startMutation.mutate(
      { targetUrl: url, agents: selectedAgents },
      {
        onSuccess: (response) => {
          setExecutionId(response.data.id);
        },
      }
    );
  };

  return (
    <div className="sb-ui-container">
      <h1 className="sb-ui-heading sb-ui-heading--h1" style={{ marginBottom: '1.5rem' }}>
        Nueva Auditoría
      </h1>

      <UrlInput value={url} onChange={setUrl} />

      <div style={{ marginTop: '1.5rem' }}>
        <AgentSelector selected={selectedAgents} onChange={setSelectedAgents} />
      </div>

      <div style={{ marginTop: '1.5rem' }}>
        <button
          className="sb-ui-btn sb-ui-btn--primary"
          onClick={handleStart}
          disabled={isRunning || selectedAgents.length === 0 || !url || startMutation.isPending}
        >
          {startMutation.isPending ? 'Iniciando...' : 'Iniciar Auditoría'}
        </button>
      </div>

      {startMutation.isError && (
        <div className="sb-ui-alert sb-ui-alert--danger" style={{ marginTop: '1rem' }}>
          {startMutation.error.message}
        </div>
      )}

      {execution?.agentResults && (
        <ExecutionProgress agentResults={execution.agentResults} />
      )}
    </div>
  );
};

export default AnalysisPage;
