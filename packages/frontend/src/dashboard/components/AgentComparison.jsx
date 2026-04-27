import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';

/**
 * Etiquetas en español para los nombres de agentes.
 * @type {Record<string, string>}
 */
const AGENT_LABELS = {
  frontend_findings: 'Frontend',
  accessibility: 'Accesibilidad',
  security: 'Seguridad',
  performance: 'Rendimiento',
  design_system: 'Design System',
};

/**
 * Gráfico de barras comparativo de puntuaciones por agente.
 * @param {Object} props
 * @param {Record<string, number>} props.scores - Puntuaciones por agente
 * @returns {React.ReactElement} Gráfico de comparación de agentes
 */
const AgentComparison = ({ scores = {} }) => {
  const chartData = Object.entries(scores).map(([key, score]) => ({
    agent: AGENT_LABELS[key] || key,
    score,
  }));

  if (chartData.length === 0) return null;

  return (
    <div className="sb-ui-card">
      <div className="sb-ui-card__header">
        <h3 className="sb-ui-card__title">Comparación por Agente</h3>
      </div>
      <div className="sb-ui-card__body">
        <ResponsiveContainer width="100%" height={300}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="agent" />
            <YAxis domain={[0, 100]} />
            <Tooltip />
            <Bar dataKey="score" fill="#0066cc" name="Puntuación" />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};

export default AgentComparison;
