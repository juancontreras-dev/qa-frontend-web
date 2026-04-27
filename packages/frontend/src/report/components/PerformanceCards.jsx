import React from 'react';

/**
 * Mapeo de clasificación de métrica a variante sb-ui.
 * @type {Record<string, string>}
 */
const RATING_VARIANT = {
  PASS: 'sb-ui-badge--success',
  WARN: 'sb-ui-badge--warning',
  FAIL: 'sb-ui-badge--danger',
};

/**
 * Tarjetas de rendimiento por página con métricas Core Web Vitals.
 * Muestra LCP, CLS, FCP, TTI con clasificación PASS/WARN/FAIL.
 * @param {Object} props
 * @param {Array<Object>} props.pages - Páginas con métricas de rendimiento
 * @returns {React.ReactElement} Grid de tarjetas de rendimiento
 */
const PerformanceCards = ({ pages = [] }) => {
  if (pages.length === 0) return null;

  const metricLabels = { lcp: 'LCP', cls: 'CLS', fcp: 'FCP', tti: 'TTI' };

  return (
    <div style={{ marginTop: '1rem' }}>
      <h4 className="sb-ui-heading sb-ui-heading--h4">Core Web Vitals</h4>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1rem', marginTop: '0.75rem' }}>
        {pages.map((page, idx) => (
          <div className="sb-ui-card" key={idx}>
            <div className="sb-ui-card__header">
              <h5 className="sb-ui-card__title" style={{ fontSize: '0.875rem' }}>
                {page.url || page.pageUrl || `Página ${idx + 1}`}
              </h5>
            </div>
            <div className="sb-ui-card__body">
              {Object.entries(metricLabels).map(([key, label]) => {
                const metric = page.metrics?.[key] || page[key];
                if (!metric) return null;
                return (
                  <div key={key} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.5rem' }}>
                    <span className="sb-ui-text--body">{label}: {metric.value ?? '—'}</span>
                    <span className={`sb-ui-badge ${RATING_VARIANT[metric.rating] || 'sb-ui-badge--secondary'}`}>
                      {metric.rating || '—'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default PerformanceCards;
