import React from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from '../shared/components/Layout.jsx';
import AnalysisPage from '../analysis/pages/AnalysisPage.jsx';
import ReportPage from '../report/pages/ReportPage.jsx';
import DomainsPage from '../domains/pages/DomainsPage.jsx';
import DashboardPage from '../dashboard/pages/DashboardPage.jsx';

/**
 * Componente raíz de la aplicación.
 * Configura el enrutamiento principal con React Router 6.x.
 * @returns {React.ReactElement} Árbol de rutas de la aplicación
 */
const App = () => {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<AnalysisPage />} />
          <Route path="/executions/:id" element={<ReportPage />} />
          <Route path="/domains" element={<DomainsPage />} />
          <Route path="/domains/:domain" element={<DashboardPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
};

export default App;
