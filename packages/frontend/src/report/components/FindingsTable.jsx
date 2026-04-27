import React from 'react';
import SeverityTag from '../../shared/components/SeverityTag.jsx';

/**
 * Tabla de hallazgos con columnas: ID, Descripción, Severidad, Página, Recomendación.
 * Usa clases sb-ui-table para estilos.
 * @param {Object} props
 * @param {Array<Object>} props.findings - Lista de hallazgos del agente
 * @returns {React.ReactElement} Tabla de hallazgos
 */
const FindingsTable = ({ findings = [] }) => {
  if (findings.length === 0) {
    return <p className="sb-ui-text--body">No se encontraron hallazgos.</p>;
  }

  return (
    <div className="sb-ui-table-container">
      <table className="sb-ui-table">
        <thead>
          <tr>
            <th className="sb-ui-table__th">ID</th>
            <th className="sb-ui-table__th">Descripción</th>
            <th className="sb-ui-table__th">Severidad</th>
            <th className="sb-ui-table__th">Página</th>
            <th className="sb-ui-table__th">Recomendación</th>
          </tr>
        </thead>
        <tbody>
          {findings.map((finding) => (
            <tr key={finding.findingId} className="sb-ui-table__tr">
              <td className="sb-ui-table__td">{finding.findingId}</td>
              <td className="sb-ui-table__td">{finding.description}</td>
              <td className="sb-ui-table__td">
                <SeverityTag severity={finding.severity} />
              </td>
              <td className="sb-ui-table__td">{finding.pageUrl || '—'}</td>
              <td className="sb-ui-table__td">{finding.recommendation || '—'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
};

export default FindingsTable;
