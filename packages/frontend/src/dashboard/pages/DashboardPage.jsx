import React from 'react';
import { useParams } from 'react-router-dom';
import useDomainDashboard from '../hooks/useDomainDashboard.js';
import useDomainExecutions from '../hooks/useDomainExecutions.js';
import KeyMetrics from '../components/KeyMetrics.jsx';
import ScoreEvolution from '../components/ScoreEvolution.jsx';
import AgentComparison from '../components/AgentComparison.jsx';
import TrendIndicator from '../components/TrendIndicator.jsx';
import IssueTrends from '../components/IssueTrends.jsx';
import ExecutionHistory from '../components/ExecutionHistory.jsx';

/**
 * Página de dashboard para un dominio específico.
 * Compone KeyMetrics + ScoreEvolution + AgentComparison + TrendIndicator + IssueTrends + ExecutionHistory.
 * @returns {React.ReactElement} Dashboard del dominio
 */
const DashboardPage = () => {
  const { domain } = useParams();
  const { data: dashData, isLoading, isError, error } = useDomainDashboard(domain);
  const { data: execData } = useDomainExecutions(domain);

  if (isLoading) {
    return (
      <div className="sb-ui-container">
        <p className="sb-ui-text--body">Cargando dashboard...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="sb-ui-container">
        <div className="sb-ui-alert sb-ui-alert--danger">
          Error al cargar dashboard: {error.message}
        </div>
      </div>
    );
  }

  const dashboard = dashData?.data;
  if (!dashboard) return null;

  const executions = execData?.data || [];

  return (
    <div className="sb-ui-container">
      <h1 className="sb-ui-heading sb-ui-heading--h1" style={{ marginBottom: '1.5rem' }}>
        Dashboard — {dashboard.baseDomain}
      </h1>

      <KeyMetrics metrics={dashboard.keyMetrics} />

      <div style={{ display: 'grid', gridTemplateColumns: '1fr auto', gap: '1rem', marginTop: '1.5rem' }}>
        <ScoreEvolution data={dashboard.scoreEvolution} />
        <TrendIndicator
          trend={dashboard.scoreComparison?.trend}
          delta={dashboard.scoreComparison?.delta}
        />
      </div>

      <div style={{ marginTop: '1.5rem' }}>
        <AgentComparison scores={dashboard.latestAgentScores} />
      </div>

      <div style={{ marginTop: '1.5rem' }}>
        <IssueTrends data={dashboard.issueTrends} />
      </div>

      <ExecutionHistory executions={executions} />
    </div>
  );
};

export default DashboardPage;
