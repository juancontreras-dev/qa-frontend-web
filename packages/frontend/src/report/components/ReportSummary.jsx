import React from 'react';
import ScoreBadge from '../../shared/components/ScoreBadge.jsx';

/**
 * Resumen global del informe de auditoría.
 * Muestra URL, dominio, timestamp, páginas, hallazgos, tech stack, Global Score y severidades.
 * @param {Object} props
 * @param {Object} props.execution - Datos completos de la ejecución
 * @returns {React.ReactElement} Resumen del informe
 */
const ReportSummary = ({ execution }) => {
  const {
    targetUrl,
    baseDomain,
    createdAt,
    discoveredPages = [],
    techStack = {},
    globalScore,
    agentResults = [],
  } = execution;

  const totalFindings = agentResults.reduce(
    (sum, r) => sum + (r.findings?.length || 0),
    0
  );

  const severityCounts = agentResults.reduce(
    (acc, r) => {
      (r.findings || []).forEach((f) => {
        acc[f.severity] = (acc[f.severity] || 0) + 1;
      });
      return acc;
    },
    { critical: 0, high: 0, medium: 0, low: 0, informative: 0 }
  );

  const frameworks = techStack.frameworks || [];
  const serverTech = techStack.server || [];

  return (
    <div className="sb-ui-card">
      <div className="sb-ui-card__header">
        <h2 className="sb-ui-card__title">Resumen de Auditoría</h2>
      </div>
      <div className="sb-ui-card__body">
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
          <div>
            <p className="sb-ui-text--caption">URL Objetivo</p>
            <p className="sb-ui-text--body">{targetUrl}</p>
          </div>
          <div>
            <p className="sb-ui-text--caption">Dominio</p>
            <p className="sb-ui-text--body">{baseDomain}</p>
          </div>
          <div>
            <p className="sb-ui-text--caption">Fecha</p>
            <p className="sb-ui-text--body">{new Date(createdAt).toLocaleString('es-CO')}</p>
          </div>
          <div>
            <p className="sb-ui-text--caption">Páginas Descubiertas</p>
            <p className="sb-ui-text--body">{discoveredPages.length}</p>
          </div>
          <div>
            <p className="sb-ui-text--caption">Total Hallazgos</p>
            <p className="sb-ui-text--body">{totalFindings}</p>
          </div>
          <div>
            <p className="sb-ui-text--caption">Stack Tecnológico</p>
            <p className="sb-ui-text--body">
              {[...frameworks, ...serverTech].join(', ') || '—'}
            </p>
          </div>
        </div>

        <div style={{ marginTop: '1.5rem', display: 'flex', alignItems: 'center', gap: '1rem' }}>
          <span className="sb-ui-text--caption">Puntuación Global:</span>
          <ScoreBadge score={globalScore} />
        </div>

        <div style={{ marginTop: '1rem', display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <span className="sb-ui-badge sb-ui-badge--danger">Crítico: {severityCounts.critical}</span>
          <span className="sb-ui-badge sb-ui-badge--danger">Alto: {severityCounts.high}</span>
          <span className="sb-ui-badge sb-ui-badge--warning">Medio: {severityCounts.medium}</span>
          <span className="sb-ui-badge sb-ui-badge--info">Bajo: {severityCounts.low}</span>
          <span className="sb-ui-badge sb-ui-badge--info">Informativo: {severityCounts.informative}</span>
        </div>
      </div>
    </div>
  );
};

export default ReportSummary;
