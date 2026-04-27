import React from 'react';
import AgentStatusCard from './AgentStatusCard.jsx';

/**
 * Barra de progreso que muestra el porcentaje de agentes completados.
 * Renderiza un AgentStatusCard por cada agente en ejecución.
 * @param {Object} props
 * @param {Array<{agentName: string, status: string}>} props.agentResults - Resultados parciales de agentes
 * @returns {React.ReactElement} Progreso de ejecución con tarjetas de agentes
 */
const ExecutionProgress = ({ agentResults }) => {
  if (!agentResults || agentResults.length === 0) return null;

  const total = agentResults.length;
  const completed = agentResults.filter(
    (r) => r.status === 'completed' || r.status === 'failed'
  ).length;
  const percent = Math.round((completed / total) * 100);

  return (
    <div className="sb-ui-card" style={{ marginTop: '1.5rem' }}>
      <div className="sb-ui-card__header">
        <h3 className="sb-ui-card__title">Progreso de Ejecución</h3>
      </div>
      <div className="sb-ui-card__body">
        <div className="sb-ui-progress" style={{ marginBottom: '1rem' }}>
          <div
            className="sb-ui-progress__bar"
            role="progressbar"
            style={{ width: `${percent}%` }}
            aria-valuenow={percent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            {percent}%
          </div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {agentResults.map((result) => (
            <AgentStatusCard
              key={result.agentName}
              agentName={result.agentName}
              status={result.status}
            />
          ))}
        </div>
      </div>
    </div>
  );
};

export default ExecutionProgress;
