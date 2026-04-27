import React, { useState } from 'react';
import ScoreBadge from '../../shared/components/ScoreBadge.jsx';
import SeverityTag from '../../shared/components/SeverityTag.jsx';
import FindingsTable from './FindingsTable.jsx';
import SecurityHeaders from './SecurityHeaders.jsx';
import PerformanceCards from './PerformanceCards.jsx';

/**
 * Etiquetas en español para los nombres de agentes.
 * @type {Record<string, string>}
 */
const AGENT_LABELS = {
  frontend_findings: 'Hallazgos Frontend',
  accessibility: 'Accesibilidad',
  security: 'Seguridad',
  performance: 'Rendimiento',
  design_system: 'Design System',
};

/**
 * Pestañas sb-ui por agente completado.
 * Cada pestaña muestra score, resumen de severidad, FindingsTable.
 * Security muestra SecurityHeaders adicional. Performance muestra PerformanceCards.
 * @param {Object} props
 * @param {Array<Object>} props.agentResults - Resultados de agentes completados
 * @returns {React.ReactElement} Componente de pestañas por agente
 */
const AgentTabs = ({ agentResults = [] }) => {
  const completed = agentResults.filter((r) => r.status === 'completed');
  const [activeTab, setActiveTab] = useState(completed[0]?.agentName || '');

  if (completed.length === 0) return null;

  const activeResult = completed.find((r) => r.agentName === activeTab);

  /**
   * Calcula conteos de severidad para un resultado de agente.
   * @param {Object} result - Resultado del agente
   * @returns {Record<string, number>} Conteos por severidad
   */
  const getSeverityCounts = (result) => {
    const counts = { critical: 0, high: 0, medium: 0, low: 0, informative: 0 };
    (result.findings || []).forEach((f) => {
      counts[f.severity] = (counts[f.severity] || 0) + 1;
    });
    return counts;
  };

  return (
    <div className="sb-ui-card" style={{ marginTop: '1.5rem' }}>
      <div className="sb-ui-tabs">
        <ul className="sb-ui-tabs__list" role="tablist">
          {completed.map((result) => (
            <li key={result.agentName} className="sb-ui-tabs__item" role="presentation">
              <button
                className={`sb-ui-tabs__tab ${activeTab === result.agentName ? 'sb-ui-tabs__tab--active' : ''}`}
                role="tab"
                aria-selected={activeTab === result.agentName}
                onClick={() => setActiveTab(result.agentName)}
              >
                {AGENT_LABELS[result.agentName] || result.agentName}
              </button>
            </li>
          ))}
        </ul>
      </div>

      {activeResult && (
        <div className="sb-ui-card__body" role="tabpanel">
          <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '1rem' }}>
            <span className="sb-ui-text--caption">Puntuación:</span>
            <ScoreBadge score={activeResult.agentScore} />
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
            {Object.entries(getSeverityCounts(activeResult)).map(([sev, count]) =>
              count > 0 ? (
                <span key={sev} style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                  <SeverityTag severity={sev} /> {count}
                </span>
              ) : null
            )}
          </div>

          <FindingsTable findings={activeResult.findings} />

          {activeResult.agentName === 'security' && activeResult.summary?.headers && (
            <SecurityHeaders headers={activeResult.summary.headers} />
          )}

          {activeResult.agentName === 'performance' && activeResult.summary?.pages && (
            <PerformanceCards pages={activeResult.summary.pages} />
          )}
        </div>
      )}
    </div>
  );
};

export default AgentTabs;
