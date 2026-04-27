import React from 'react';
import { useParams } from 'react-router-dom';
import useExecution from '../hooks/useExecution.js';
import ReportSummary from '../components/ReportSummary.jsx';
import AgentTabs from '../components/AgentTabs.jsx';
import ScreenshotGallery from '../components/ScreenshotGallery.jsx';
import Recommendations from '../components/Recommendations.jsx';
import { generatePdf } from '../../pdf/pdf-generator.js';

/**
 * Página completa del informe de una ejecución.
 * Compone ReportSummary + AgentTabs + ScreenshotGallery + Recommendations.
 * Incluye botón "Descargar PDF" que genera el informe en PDF.
 * @returns {React.ReactElement} Página de reporte
 */
const ReportPage = () => {
  const { id } = useParams();
  const { data, isLoading, isError, error } = useExecution(id);

  if (isLoading) {
    return (
      <div className="sb-ui-container">
        <p className="sb-ui-text--body">Cargando informe...</p>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="sb-ui-container">
        <div className="sb-ui-alert sb-ui-alert--danger">
          Error al cargar el informe: {error.message}
        </div>
      </div>
    );
  }

  const execution = data?.data;
  if (!execution) return null;

  /**
   * Genera y descarga el PDF del informe.
   */
  const handleDownloadPdf = () => {
    generatePdf(execution);
  };

  return (
    <div className="sb-ui-container">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1.5rem' }}>
        <h1 className="sb-ui-heading sb-ui-heading--h1">Informe de Auditoría</h1>
        <button className="sb-ui-button sb-ui-button--primary sb-ui-button--fill sb-ui-button--icon-left" onClick={handleDownloadPdf}>
          <i className="fa-solid fa-file-pdf" aria-hidden="true" />
          Descargar PDF
        </button>
      </div>

      <ReportSummary execution={execution} />
      <AgentTabs agentResults={execution.agentResults} />
      <ScreenshotGallery pages={execution.discoveredPages} />
      <Recommendations agentResults={execution.agentResults} />
    </div>
  );
};

export default ReportPage;
