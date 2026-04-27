import { jsPDF } from 'jspdf';
import html2canvas from 'html2canvas';
import reporteTemplate from './reporte-master.html?raw';

/**
 * Mapa de nombres de agentes a etiquetas en español.
 * @type {Record<string, string>}
 */
const AGENT_LABELS = {
  frontend_findings: 'Hallazgos Frontend',
  accessibility: 'Accesibilidad',
  security: 'Seguridad',
  performance: 'Rendimiento',
  design_system: 'Design System'
};

/**
 * Mapa de severidad a clase CSS para tablas.
 * @type {Record<string, string>}
 */
const SEV_CLASS = {
  critical: 'sev-critical',
  high: 'sev-high',
  medium: 'sev-medium',
  low: 'sev-low',
  informative: 'sev-info'
};

/**
 * Agrega conteos de severidad de todos los agentes.
 * @param {Array} agentResults
 * @returns {{critical: number, high: number, medium: number, low: number, informative: number}}
 */
const aggregateSeverity = (agentResults) => {
  const counts = { critical: 0, high: 0, medium: 0, low: 0, informative: 0 };
  for (const ar of (agentResults || [])) {
    for (const f of (ar.findings || [])) {
      if (counts[f.severity] !== undefined) counts[f.severity]++;
    }
  }
  return counts;
};

/**
 * Determina la clase CSS del color del score.
 * @param {number} score
 * @returns {string}
 */
const getScoreColorClass = (score) => {
  if (score >= 80) return 'score-green';
  if (score >= 60) return 'score-yellow';
  return 'score-red';
};

/**
 * Genera el diagnóstico general basado en el score.
 * @param {number} score
 * @param {Object} counts - Conteos de severidad
 * @returns {string}
 */
const buildDiagnostic = (score, counts) => {
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  if (score >= 80) return `La aplicación presenta un buen estado general con ${total} hallazgo(s). Se recomienda atender los hallazgos menores para mantener la calidad.`;
  if (score >= 60) return `La aplicación presenta un estado aceptable con ${total} hallazgo(s), incluyendo ${counts.critical} crítico(s) y ${counts.high} alto(s). Se recomienda priorizar la corrección de hallazgos de alta severidad.`;
  return `La aplicación presenta problemas significativos con ${total} hallazgo(s), incluyendo ${counts.critical} crítico(s) y ${counts.high} alto(s). Se requiere atención inmediata en los hallazgos críticos.`;
};

/**
 * Genera las filas HTML de hallazgos de frontend para la tabla.
 * @param {Array} agentResults
 * @returns {string} HTML de filas <tr>
 */
const buildFrontendFindingsRows = (agentResults) => {
  const allFindings = (agentResults || [])
    .filter(ar => ar.status === 'completed')
    .flatMap(ar => (ar.findings || []).map(f => ({ ...f, agentName: ar.agentName })));

  if (allFindings.length === 0) {
    return '<tr><td colspan="5" style="text-align:center;color:#64748b;">No se detectaron hallazgos</td></tr>';
  }

  return allFindings.map(f => {
    const sevClass = SEV_CLASS[f.severity] || 'sev-info';
    const sevLabel = { critical: 'Crítico', high: 'Alto', medium: 'Medio', low: 'Bajo', informative: 'Info' }[f.severity] || f.severity;
    const agentLabel = AGENT_LABELS[f.agentName] || f.agentName;
    return `<tr>
      <td><code>${f.findingId}</code></td>
      <td class="${sevClass}">${sevLabel}</td>
      <td>${agentLabel}</td>
      <td>${(f.description || '').substring(0, 120)}</td>
      <td style="font-size:10px;word-break:break-all;">${f.pageUrl || '—'}</td>
    </tr>`;
  }).join('\n');
};

/**
 * Genera las tarjetas HTML de cabeceras de seguridad.
 * @param {Array} agentResults
 * @returns {string} HTML de tarjetas
 */
const buildSecurityHeadersRows = (agentResults) => {
  const secAgent = (agentResults || []).find(ar => ar.agentName === 'security' && ar.status === 'completed');
  if (!secAgent) return '<div style="color:#64748b;font-size:12px;">Agente de seguridad no ejecutado</div>';

  const headers = secAgent.summary?.headerResults || secAgent.summary?.securityHeaders || [];
  if (headers.length === 0) return '<div style="color:#64748b;font-size:12px;">Sin datos de cabeceras</div>';

  return headers.map(h => {
    const statusClass = { PASS: 'status-pass', WARN: 'status-warn', FAIL: 'status-fail' }[h.status] || '';
    return `<div class="header-card">
      <div class="hdr-name">${h.name || h.header}</div>
      <div>Valor: ${h.value || '—'}</div>
      <div class="hdr-status ${statusClass}">${h.status}</div>
    </div>`;
  }).join('\n');
};

/**
 * Genera las filas HTML de pruebas de inyección.
 * @param {Array} agentResults
 * @returns {string} HTML de filas <tr>
 */
const buildSecurityProbeRows = (agentResults) => {
  const secAgent = (agentResults || []).find(ar => ar.agentName === 'security' && ar.status === 'completed');
  if (!secAgent) return '<tr><td colspan="6" style="text-align:center;color:#64748b;">No ejecutado</td></tr>';

  const injectionFindings = (secAgent.findings || []).filter(f => f.metadata?.type === 'injection');
  if (injectionFindings.length === 0) {
    return '<tr><td colspan="6" style="text-align:center;color:#64748b;">No se detectaron vulnerabilidades de inyección</td></tr>';
  }

  return injectionFindings.map(f => {
    const sevClass = SEV_CLASS[f.severity] || '';
    const sevLabel = { critical: 'Crítico', high: 'Alto', medium: 'Medio', low: 'Bajo' }[f.severity] || f.severity;
    return `<tr>
      <td><code>${f.findingId}</code></td>
      <td class="${sevClass}">${sevLabel}</td>
      <td>${f.metadata?.injectionType?.toUpperCase() || '—'}</td>
      <td>${f.pageUrl || '—'}</td>
      <td class="${f.metadata?.status === 'FAIL' ? 'status-fail' : 'status-pass'}">${f.metadata?.status || '—'}</td>
      <td style="font-size:10px;">${(f.description || '').substring(0, 80)}</td>
    </tr>`;
  }).join('\n');
};

/**
 * Genera las tarjetas HTML de rendimiento.
 * @param {Array} agentResults
 * @returns {string} HTML de tarjetas
 */
const buildPerfCards = (agentResults) => {
  const perfAgent = (agentResults || []).find(ar => ar.agentName === 'performance' && ar.status === 'completed');
  if (!perfAgent) return '<div style="color:#64748b;font-size:12px;">Agente de rendimiento no ejecutado</div>';

  const pageMetrics = perfAgent.summary?.pageMetrics || [];
  if (pageMetrics.length === 0) return '<div style="color:#64748b;font-size:12px;">Sin métricas de rendimiento</div>';

  return pageMetrics.map(pm => {
    const vitals = pm.vitals || {};
    const classifications = pm.classifications || {};
    const metricsHtml = Object.entries(vitals).map(([key, val]) => {
      const cls = classifications[key] || 'N/A';
      const statusClass = { PASS: 'status-pass', WARN: 'status-warn', FAIL: 'status-fail' }[cls] || '';
      const unit = key === 'CLS' ? '' : 's';
      return `<div class="metric"><span>${key}</span><span class="${statusClass}">${typeof val === 'number' ? val.toFixed(2) : val}${unit} (${cls})</span></div>`;
    }).join('');

    return `<div class="perf-card">
      <div class="page-url">${pm.pageUrl || '—'}</div>
      ${pm.lighthouseScore !== null && pm.lighthouseScore !== undefined ? `<div class="metric"><strong>Lighthouse</strong><span>${pm.lighthouseScore}/100</span></div>` : ''}
      ${metricsHtml}
    </div>`;
  }).join('\n');
};

/**
 * Genera el HTML de capturas de pantalla.
 * @param {Array} discoveredPages
 * @returns {string} HTML de screenshots
 */
const buildScreenshots = (discoveredPages) => {
  const withScreenshots = (discoveredPages || []).filter(p => p.screenshotBase64);
  if (withScreenshots.length === 0) return '<div style="color:#64748b;font-size:12px;">No hay capturas disponibles</div>';

  return withScreenshots.map(p =>
    `<div class="screenshot-item">
      <img src="data:image/png;base64,${p.screenshotBase64}" alt="${p.title || p.url}" />
      <div class="caption">${p.title || p.url}</div>
    </div>`
  ).join('\n');
};

/**
 * Genera el HTML de recomendaciones priorizadas.
 * @param {Array} agentResults
 * @returns {string} HTML de recomendaciones
 */
const buildRecommendations = (agentResults) => {
  const priorities = [
    { severity: 'critical', priority: 'P1', label: 'Crítica', cssClass: 'rec-p1' },
    { severity: 'high', priority: 'P2', label: 'Alta', cssClass: 'rec-p2' },
    { severity: 'medium', priority: 'P3', label: 'Media', cssClass: 'rec-p3' },
    { severity: 'low', priority: 'P4', label: 'Baja', cssClass: 'rec-p4' }
  ];

  const allFindings = (agentResults || [])
    .filter(ar => ar.status === 'completed')
    .flatMap(ar => ar.findings || []);

  const items = [];
  for (const { severity, priority, label, cssClass } of priorities) {
    const matches = allFindings.filter(f => f.severity === severity && f.recommendation);
    for (const f of matches) {
      items.push(`<li class="${cssClass}"><strong>[${priority}] ${f.findingId}</strong>: ${f.recommendation}</li>`);
    }
  }

  return items.length > 0 ? items.join('\n') : '<li style="border-color:#16a34a;">Sin recomendaciones — la aplicación no presenta hallazgos significativos.</li>';
};

/**
 * Genera el HTML de la lista de páginas visitadas.
 * @param {Array} discoveredPages
 * @returns {string} HTML de items <li>
 */
const buildPaginasLista = (discoveredPages) => {
  if (!discoveredPages || discoveredPages.length === 0) return '<li>No se descubrieron páginas</li>';
  return discoveredPages.map((p, i) =>
    `<li><strong>${i + 1}.</strong> ${p.title || 'Sin título'} — <span style="color:#64748b;font-size:11px;">${p.url}</span></li>`
  ).join('\n');
};

/**
 * Reemplaza todos los placeholders en la plantilla HTML con datos reales.
 * @param {Object} execution - Datos completos de la ejecución
 * @returns {string} HTML con datos reemplazados
 */
const fillTemplate = (execution) => {
  const counts = aggregateSeverity(execution.agentResults);
  const totalFindings = Object.values(counts).reduce((a, b) => a + b, 0);
  const score = execution.globalScore != null ? Math.round(execution.globalScore) : 0;
  const timestamp = new Date(execution.createdAt).toLocaleString('es-CO');
  const techStack = execution.techStack || {};
  const stackText = [...(techStack.frameworks || []), ...(techStack.libraries || []), ...(techStack.server || [])].join(', ') || 'No detectado';
  const hostname = new URL(execution.targetUrl).hostname;

  let html = reporteTemplate;

  const replacements = {
    '{{SITE_NAME}}': hostname,
    '{{AMBIENTE}}': 'Producción',
    '{{TIMESTAMP}}': timestamp,
    '{{URL_BASE}}': execution.targetUrl,
    '{{PAGINAS}}': String(execution.discoveredPages?.length || 0),
    '{{TOTAL_HALLAZGOS}}': String(totalFindings),
    '{{STACK}}': stackText,
    '{{SCORE}}': String(score),
    '{{SCORE_COLOR_CLASS}}': getScoreColorClass(score),
    '{{N_CRITICOS}}': String(counts.critical),
    '{{N_ALTOS}}': String(counts.high),
    '{{N_MEDIOS}}': String(counts.medium),
    '{{N_BAJOS}}': String(counts.low + counts.informative),
    '{{DIAGNOSTICO_GENERAL}}': buildDiagnostic(score, counts),
    '{{PAGINAS_LISTA}}': buildPaginasLista(execution.discoveredPages),
    '{{FRONTEND_FINDINGS_ROWS}}': buildFrontendFindingsRows(execution.agentResults),
    '{{SECURITY_HEADERS_ROWS}}': buildSecurityHeadersRows(execution.agentResults),
    '{{SECURITY_PROBE_ROWS}}': buildSecurityProbeRows(execution.agentResults),
    '{{PERF_CARDS}}': buildPerfCards(execution.agentResults),
    '{{SCREENSHOTS}}': buildScreenshots(execution.discoveredPages),
    '{{RECOMMENDATIONS}}': buildRecommendations(execution.agentResults)
  };

  for (const [placeholder, value] of Object.entries(replacements)) {
    html = html.replaceAll(placeholder, value);
  }

  return html;
};

/**
 * Genera el PDF del informe de auditoría usando la plantilla reporte-master.html.
 * Renderiza el HTML en un iframe oculto, captura cada página con html2canvas,
 * y las agrega al PDF con jsPDF.
 * @param {Object} execution - Datos completos de la ejecución (ExecutionResult)
 * @returns {Promise<void>} Descarga el PDF automáticamente
 */
const generatePdf = async (execution) => {
  const filledHtml = fillTemplate(execution);

  // Crear iframe oculto para renderizar el HTML
  const iframe = document.createElement('iframe');
  iframe.style.cssText = 'position:fixed;left:-9999px;top:0;width:210mm;height:297mm;border:none;';
  document.body.appendChild(iframe);

  const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
  iframeDoc.open();
  iframeDoc.write(filledHtml);
  iframeDoc.close();

  // Esperar a que el contenido se renderice
  await new Promise(resolve => setTimeout(resolve, 500));

  const pages = iframeDoc.querySelectorAll('.page');
  const doc = new jsPDF('p', 'mm', 'a4');

  for (let i = 0; i < pages.length; i++) {
    const canvas = await html2canvas(pages[i], {
      scale: 2,
      useCORS: true,
      allowTaint: true,
      width: pages[i].scrollWidth,
      height: pages[i].scrollHeight
    });

    const imgData = canvas.toDataURL('image/png');
    const imgWidth = 210;
    const imgHeight = (canvas.height * imgWidth) / canvas.width;

    if (i > 0) doc.addPage();
    doc.addImage(imgData, 'PNG', 0, 0, imgWidth, imgHeight);
  }

  // Limpiar iframe
  document.body.removeChild(iframe);

  // Descargar PDF
  const domain = new URL(execution.targetUrl).hostname;
  const date = new Date().toISOString().split('T')[0];
  doc.save(`audit-${domain}-${date}.pdf`);
};

export default generatePdf;
