import React from 'react';
import { useNavigate } from 'react-router-dom';
import ScoreBadge from '../../shared/components/ScoreBadge.jsx';

/**
 * Tabla cronológica de ejecuciones de un dominio.
 * Muestra fecha, agentes, puntuación global y total de hallazgos.
 * Clic en una fila navega a /executions/:id.
 * @param {Object} props
 * @param {Array<Object>} props.executions - Lista de ejecuciones del dominio
 * @returns {React.ReactElement} Tabla de historial de ejecuciones
 */
const ExecutionHistory = ({ executions = [] }) => {
  const navigate = useNavigate();

  if (executions.length === 0) return null;

  return (
    <div className="sb-ui-card" style={{ marginTop: '1.5rem' }}>
      <div className="sb-ui-card__header">
        <h3 className="sb-ui-card__title">Historial de Ejecuciones</h3>
      </div>
      <div className="sb-ui-card__body">
        <div className="sb-ui-table-container">
          <table className="sb-ui-table">
            <thead>
              <tr>
                <th className="sb-ui-table__th">Fecha</th>
                <th className="sb-ui-table__th">Agentes</th>
                <th className="sb-ui-table__th">Puntuación</th>
                <th className="sb-ui-table__th">Hallazgos</th>
              </tr>
            </thead>
            <tbody>
              {executions.map((exec) => (
                <tr
                  key={exec.id}
                  className="sb-ui-table__tr sb-ui-table__tr--clickable"
                  style={{ cursor: 'pointer' }}
                  onClick={() => navigate(`/executions/${exec.id}`)}
                >
                  <td className="sb-ui-table__td">
                    {new Date(exec.createdAt).toLocaleString('es-CO')}
                  </td>
                  <td className="sb-ui-table__td">
                    {exec.agentsRequested?.join(', ') || '—'}
                  </td>
                  <td className="sb-ui-table__td">
                    <ScoreBadge score={exec.globalScore} />
                  </td>
                  <td className="sb-ui-table__td">{exec.totalFindings ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ExecutionHistory;
