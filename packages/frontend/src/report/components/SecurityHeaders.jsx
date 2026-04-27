import React from 'react';

/**
 * Mapeo de estado de cabecera a variante sb-ui.
 * @type {Record<string, string>}
 */
const STATUS_VARIANT = {
  PASS: 'sb-ui-badge--success',
  WARN: 'sb-ui-badge--warning',
  FAIL: 'sb-ui-badge--danger',
};

/**
 * Tabla de cabeceras de seguridad HTTP con estado PASS/WARN/FAIL.
 * @param {Object} props
 * @param {Array<{header: string, value: string, status: string}>} props.headers - Cabeceras analizadas
 * @returns {React.ReactElement} Tabla de cabeceras de seguridad
 */
const SecurityHeaders = ({ headers = [] }) => {
  if (headers.length === 0) return null;

  return (
    <div className="sb-ui-table-container" style={{ marginTop: '1rem' }}>
      <h4 className="sb-ui-heading sb-ui-heading--h4">Cabeceras de Seguridad</h4>
      <table className="sb-ui-table">
        <thead>
          <tr>
            <th className="sb-ui-table__th">Cabecera</th>
            <th className="sb-ui-table__th">Valor</th>
            <th className="sb-ui-table__th">Estado</th>
          </tr>
        </thead>
        <tbody>
          {headers.map((h) => (
            <tr key={h.header} className="sb-ui-table__tr">
              <td className="sb-ui-table__td">{h.header}</td>
              <td className="sb-ui-table__td">{h.value || '—'}</td>
              <td className="sb-ui-table__td">
                <span className={`sb-ui-badge ${STATUS_VARIANT[h.status] || 'sb-ui-badge--secondary'}`}>
                  {h.status}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default SecurityHeaders;
