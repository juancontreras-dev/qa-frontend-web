import React from 'react';
import ScoreBadge from '../../shared/components/ScoreBadge.jsx';

/**
 * Cuatro tarjetas de métricas clave del dominio:
 * promedio, mejor, peor puntuación y total de ejecuciones.
 * @param {Object} props
 * @param {Object} props.metrics - Métricas clave del dominio
 * @param {number} props.metrics.averageScore - Puntuación promedio
 * @param {number} props.metrics.bestScore - Mejor puntuación
 * @param {number} props.metrics.worstScore - Peor puntuación
 * @param {number} props.metrics.totalExecutions - Total de ejecuciones
 * @returns {React.ReactElement} Grid de tarjetas de métricas
 */
const KeyMetrics = ({ metrics = {} }) => {
  const cards = [
    { label: 'Promedio', value: metrics.averageScore, isScore: true },
    { label: 'Mejor', value: metrics.bestScore, isScore: true },
    { label: 'Peor', value: metrics.worstScore, isScore: true },
    { label: 'Total Ejecuciones', value: metrics.totalExecutions, isScore: false },
  ];

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
      {cards.map((card) => (
        <div className="sb-ui-card" key={card.label}>
          <div className="sb-ui-card__body" style={{ textAlign: 'center' }}>
            <p className="sb-ui-text--caption">{card.label}</p>
            {card.isScore ? (
              <ScoreBadge score={card.value} />
            ) : (
              <p className="sb-ui-text--body" style={{ fontSize: '1.5rem', fontWeight: 700 }}>
                {card.value ?? '—'}
              </p>
            )}
          </div>
        </div>
      ))}
    </div>
  );
};

export default KeyMetrics;
