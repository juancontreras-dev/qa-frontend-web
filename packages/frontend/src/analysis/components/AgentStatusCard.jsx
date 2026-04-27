import React from 'react';

/**
 * Mapeo de estado del agente a variante sb-ui y etiqueta en español.
 * @type {Record<string, {variant: string, label: string}>}
 */
const STATUS_MAP = {
  pending: { variant: 'sb-ui-badge--secondary', label: 'Pendiente' },
  running: { variant: 'sb-ui-badge--info', label: 'Ejecutando' },
  completed: { variant: 'sb-ui-badge--success', label: 'Completado' },
  failed: { variant: 'sb-ui-badge--danger', label: 'Fallido' },
};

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
 * Tarjeta que muestra el nombre y estado de un agente individual.
 * @param {Object} props
 * @param {string} props.agentName - Clave del agente
 * @param {'pending'|'running'|'completed'|'failed'} props.status - Estado actual
 * @returns {React.ReactElement} Tarjeta de estado del agente
 */
const AgentStatusCard = ({ agentName, status }) => {
  const config = STATUS_MAP[status] || STATUS_MAP.pending;
  const label = AGENT_LABELS[agentName] || agentName;

  return (
    <div className="sb-ui-card sb-ui-card--compact">
      <div className="sb-ui-card__body" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <span className="sb-ui-text--body">{label}</span>
        <span className={`sb-ui-badge ${config.variant}`}>{config.label}</span>
      </div>
    </div>
  );
};

export default AgentStatusCard;
