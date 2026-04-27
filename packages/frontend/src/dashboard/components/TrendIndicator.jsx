import React from 'react';

/**
 * Indicador de tendencia: mejora (verde), regresión (rojo) o estable.
 * Muestra el delta entre la ejecución actual y la anterior.
 * @param {Object} props
 * @param {'improvement'|'regression'|'stable'} props.trend - Dirección de la tendencia
 * @param {number} props.delta - Diferencia de puntuación
 * @returns {React.ReactElement} Indicador visual de tendencia
 */
const TrendIndicator = ({ trend, delta }) => {
  /** @type {{color: string, icon: string, label: string}} */
  let config;

  if (trend === 'improvement') {
    config = { color: '#28a745', icon: '▲', label: 'Mejora' };
  } else if (trend === 'regression') {
    config = { color: '#dc3545', icon: '▼', label: 'Regresión' };
  } else {
    config = { color: '#6c757d', icon: '●', label: 'Estable' };
  }

  return (
    <div className="sb-ui-card sb-ui-card--compact">
      <div className="sb-ui-card__body" style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
        <span style={{ color: config.color, fontSize: '1.5rem' }}>{config.icon}</span>
        <div>
          <p className="sb-ui-text--body" style={{ fontWeight: 600 }}>{config.label}</p>
          <p className="sb-ui-text--caption" style={{ color: config.color }}>
            {delta > 0 ? '+' : ''}{delta?.toFixed(1) ?? '0.0'} puntos
          </p>
        </div>
      </div>
    </div>
  );
};

export default TrendIndicator;
