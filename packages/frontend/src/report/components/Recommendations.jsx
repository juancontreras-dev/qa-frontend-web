import React from 'react';

/**
 * Mapeo de severidad a prioridad de recomendación.
 * @type {Record<string, {priority: string, label: string}>}
 */
const PRIORITY_MAP = {
  critical: { priority: 'P1', label: 'Prioridad 1 — Crítica' },
  high: { priority: 'P2', label: 'Prioridad 2 — Alta' },
  medium: { priority: 'P3', label: 'Prioridad 3 — Media' },
  low: { priority: 'P4', label: 'Prioridad 4 — Baja' },
  informative: { priority: 'P4', label: 'Prioridad 4 — Informativa' },
};

/**
 * Recomendaciones priorizadas P1–P4 derivadas de los hallazgos por severidad.
 * @param {Object} props
 * @param {Array<Object>} props.agentResults - Resultados de todos los agentes
 * @returns {React.ReactElement} Lista de recomendaciones priorizadas
 */
const Recommendations = ({ agentResults = [] }) => {
  const allFindings = agentResults.flatMap((r) => r.findings || []);
  const withRecommendation = allFindings.filter((f) => f.recommendation);

  if (withRecommendation.length === 0) return null;

  const grouped = {};
  withRecommendation.forEach((f) => {
    const p = PRIORITY_MAP[f.severity]?.priority || 'P4';
    if (!grouped[p]) grouped[p] = [];
    grouped[p].push(f);
  });

  const sortedPriorities = ['P1', 'P2', 'P3', 'P4'].filter((p) => grouped[p]);

  return (
    <div className="sb-ui-card" style={{ marginTop: '1.5rem' }}>
      <div className="sb-ui-card__header">
        <h3 className="sb-ui-card__title">Recomendaciones</h3>
      </div>
      <div className="sb-ui-card__body">
        {sortedPriorities.map((priority) => (
          <div key={priority} style={{ marginBottom: '1.5rem' }}>
            <h4 className="sb-ui-heading sb-ui-heading--h4">
              {PRIORITY_MAP[Object.keys(PRIORITY_MAP).find((k) => PRIORITY_MAP[k].priority === priority)]?.label || priority}
            </h4>
            <ul className="sb-ui-list">
              {grouped[priority].map((f, idx) => (
                <li key={idx} className="sb-ui-list__item">
                  <strong>{f.findingId}:</strong> {f.recommendation}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </div>
  );
};

export default Recommendations;
