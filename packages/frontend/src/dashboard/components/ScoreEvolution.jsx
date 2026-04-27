import React from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

/**
 * Gráfico de líneas que muestra la evolución del Global Score a lo largo del tiempo.
 * @param {Object} props
 * @param {Array<{date: string, globalScore: number}>} props.data - Datos de evolución de puntuación
 * @returns {React.ReactElement} Gráfico de evolución de puntuación
 */
const ScoreEvolution = ({ data = [] }) => {
  if (data.length === 0) return null;

  return (
    <div className="sb-ui-card">
      <div className="sb-ui-card__header">
        <h3 className="sb-ui-card__title">Evolución de Puntuación</h3>
      </div>
      <div className="sb-ui-card__body">
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={data}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="date" />
            <YAxis domain={[0, 100]} />
            <Tooltip />
            <Line
              type="monotone"
              dataKey="globalScore"
              stroke="#0066cc"
              strokeWidth={2}
              dot={{ r: 4 }}
              name="Puntuación Global"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default ScoreEvolution;
