import React from 'react';

/**
 * Badge de puntuación con color según rango.
 * Verde (≥80), amarillo (≥60), rojo (<60).
 * @param {Object} props
 * @param {number} props.score - Puntuación 0–100
 * @returns {React.ReactElement} Badge con clase sb-ui correspondiente
 */
const ScoreBadge = ({ score }) => {
  /** @type {string} */
  let variant;
  if (score >= 80) {
    variant = 'sb-ui-badge--success';
  } else if (score >= 60) {
    variant = 'sb-ui-badge--warning';
  } else {
    variant = 'sb-ui-badge--danger';
  }

  return (
    <span className={`sb-ui-badge ${variant}`}>
      {score != null ? score.toFixed(1) : '—'}
    </span>
  );
};

export default ScoreBadge;
