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

      {selectedAgents.length === 0 && (
        <div
          className="sb-ui-card sb-ui-card--outlined"
          role="alert"
          style={{
            marginTop: '1rem',
            borderColor: 'var(--sb-ui-color-feedback-warning-base, #f5c400)',
            borderWidth: '2px',
          }}
        >
          <div className="sb-ui-card__body">
            <div className="sb-ui-card__content" style={{ flexDirection: 'row', alignItems: 'center', gap: '0.75rem' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '40px',
                  height: '40px',
                  borderRadius: '50%',
                  backgroundColor: 'var(--sb-ui-color-feedback-warning-L300, #fff6d4)',
                  flexShrink: 0,
                }}
              >
                <i
                  className="fa-solid fa-triangle-exclamation"
                  style={{ fontSize: '1.125rem', color: 'var(--sb-ui-color-feedback-warning-D200, #c9a200)' }}
                  aria-hidden="true"
                />
              </div>
              <div>
                <p className="sb-ui-card__title" style={{ marginBottom: '0.25rem' }}>
                  Sin agentes seleccionados
                </p>
                <p className="sb-ui-card__description">
                  Selecciona al menos un agente de análisis para poder iniciar la auditoría. Cada agente evalúa un aspecto diferente de la aplicación web.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      <div style={{ marginTop: '1.5rem' }}>
        <AgentSelector selected={selectedAgents} onChange={setSelectedAgents} />
      </div>

      <div style={{ marginTop: '1.5rem', display: 'flex', justifyContent: 'center' }}>
        <button
          className={`sb-ui-button sb-ui-button--primary sb-ui-button--fill sb-ui-button--icon-left${startMutation.isPending ? ' sb-ui-button--loading' : ''}`}
          onClick={handleStart}
          disabled={isRunning || selectedAgents.length === 0 || !url || startMutation.isPending}
        >
          <i className="fa-solid fa-play" aria-hidden="true" />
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
