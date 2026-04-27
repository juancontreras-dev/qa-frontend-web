import React from 'react';
import { useNavigate } from 'react-router-dom';
import useDomains from '../hooks/useDomains.js';

/**
 * Página que lista todos los dominios auditados en una tabla sb-ui.
 * Clic en un dominio navega a /domains/:domain.
 * @returns {React.ReactElement} Tabla de dominios
 */
const DomainsPage = () => {
  const navigate = useNavigate();
  const { data, isLoading, isError, error } = useDomains();

  if (isLoading) {
    return (
      <div className="sb-ui-container">
        <p className="sb-ui-text--body">Cargando dominios...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="sb-ui-container">
        <div className="sb-ui-alert sb-ui-alert--danger">
          Error al cargar dominios: {error.message}
        </div>
      </div>
    );
  }

  const domains = data?.data || [];

  return (
    <div className="sb-ui-container">
      <h1 className="sb-ui-heading sb-ui-heading--h1" style={{ marginBottom: '1.5rem' }}>
        Dominios Auditados
      </h1>

      {domains.length === 0 ? (
        <p className="sb-ui-text--body">No hay dominios auditados aún.</p>
      ) : (
        <div className="sb-ui-table-container">
          <table className="sb-ui-table">
            <thead>
              <tr>
                <th className="sb-ui-table__th">Dominio</th>
                <th className="sb-ui-table__th">Primera Auditoría</th>
                <th className="sb-ui-table__th">Última Auditoría</th>
                <th className="sb-ui-table__th">Total Ejecuciones</th>
              </tr>
            </thead>
            <tbody>
              {domains.map((d) => (
                <tr
                  key={d.baseDomain}
                  className="sb-ui-table__tr sb-ui-table__tr--clickable"
                  style={{ cursor: 'pointer' }}
                  onClick={() => navigate(`/domains/${encodeURIComponent(d.baseDomain)}`)}
                >
                  <td className="sb-ui-table__td">{d.baseDomain}</td>
                  <td className="sb-ui-table__td">
                    {new Date(d.firstSeen).toLocaleDateString('es-CO')}
                  </td>
                  <td className="sb-ui-table__td">
                    {new Date(d.lastSeen).toLocaleDateString('es-CO')}
                  </td>
                  <td className="sb-ui-table__td">{d.executionCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
};

export default DomainsPage;
