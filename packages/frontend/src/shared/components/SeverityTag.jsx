import React from 'react';

/**
 * Mapeo de severidad a variante sb-ui y etiqueta en español.
 * @type {Record<string, {variant: string, label: string}>}
 */
const SEVERITY_MAP = {
  critical: { variant: 'sb-ui-badge--danger', label: 'Crítico' },
  high: { variant: 'sb-ui-badge--danger', label: 'Alto' },
  medium: { variant: 'sb-ui-badge--warning', label: 'Medio' },
  low: { variant: 'sb-ui-badge--info', label: 'Bajo' },
  informative: { variant: 'sb-ui-badge--info', label: 'Informativo' },
};

/**
 * Tag de severidad con color y etiqueta en español.
 * critical/high → danger, medium → warning, low/informative → info.
 * @param {Object} props
 * @param {'critical'|'high'|'medium'|'low'|'informative'} props.severity - Nivel de severidad
 * @returns {React.ReactElement} Tag con clase sb-ui correspondiente
 */
const SeverityTag = ({ severity }) => {
  const config = SEVERITY_MAP[severity] || { variant: 'sb-ui-badge--info', label: severity };

  return (
    <span className={`sb-ui-badge ${config.variant}`}>
      {config.label}
    </span>
  );
};

export default SeverityTag;
