import React from 'react';
import { AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

/**
 * Gráfico de área que muestra la tendencia de hallazgos por severidad
 * en las últimas 5 ejecuciones.
 * @param {Object} props
 * @param {Array<{date: string, critical: number, high: number, medium: number, low: number, informative: number}>} props.data - Datos de tendencia
 * @returns {React.ReactElement} Gráfico de tendencia de hallazgos
 */
const IssueTrends = ({ data = [] }) => {
  if (data.length === 0) return null;

  return (
    <div className="sb-ui-card">
      <div className="sb-ui-card__header">
        <h3 className="sb-ui-card__title">Tendencia de Hallazgos</h3>
      </div>
      <div className="sb-ui-card__body">
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis />
            <Tooltip />
            <Area type="monotone" dataKey="critical" stackId="1" stroke="#dc3545" fill="#dc3545" name="Crítico" />
            <Area type="monotone" dataKey="high" stackId="1" stroke="#e85d75" fill="#e85d75" name="Alto" />
            <Area type="monotone" dataKey="medium" stackId="1" stroke="#ffc107" fill="#ffc107" name="Medio" />
            <Area type="monotone" dataKey="low" stackId="1" stroke="#17a2b8" fill="#17a2b8" name="Bajo" />
            <Area type="monotone" dataKey="informative" stackId="1" stroke="#6c757d" fill="#6c757d" name="Informativo" />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default IssueTrends;
