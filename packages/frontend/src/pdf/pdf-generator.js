import jsPDF from 'jspdf';
import 'jspdf-autotable';
import {
  PAGE,
  AGENT_LABELS,
  SEVERITY_LABELS,
  SEVERITY_COLORS,
  STATUS_COLORS,
  BRAND_COLOR,
  PRIORITY_MAP,
  TABLE_STYLES,
  aggregateSeverityCounts,
  getTotalFindings,
} from './pdf-template.js';

/**
 * Genera un PDF completo del informe de auditoría.
 * Incluye: portada, resumen ejecutivo, páginas descubiertas, hallazgos por agente,
 * cabeceras de seguridad, pruebas de inyección, tarjetas de rendimiento,
 * capturas de pantalla y recomendaciones.
 * @param {Object} execution - Datos completos de la ejecución
 */
export const generatePdf = (execution) => {
  const doc = new jsPDF('p', 'mm', 'a4');
  const {
    targetUrl,
    baseDomain,
    createdAt,
    globalScore,
    agentResults = [],
    discoveredPages = [],
    techStack = {},
  } = execution;

  const severityCounts = aggregateSeverityCounts(agentResults);
  const totalFindings = getTotalFindings(agentResults);

  addCoverPage(doc, { targetUrl, baseDomain, createdAt, globalScore, severityCounts, totalFindings, techStack });
  addExecutiveSummary(doc, { agentResults, globalScore, severityCounts, totalFindings });
  addDiscoveredPages(doc, discoveredPages);
  addAgentFindings(doc, agentResults);
  addSecuritySection(doc, agentResults);
  addPerformanceSection(doc, agentResults);
  addScreenshots(doc, discoveredPages);
  addRecommendations(doc, agentResults);

  const hostname = extractHostname(targetUrl);
  const dateStr = new Date(createdAt).toISOString().split('T')[0];
  doc.save(`audit-${hostname}-${dateStr}.pdf`);
};

/**
 * Extrae el hostname de una URL.
 * @param {string} url - URL completa
 * @returns {string} Hostname sin protocolo
 */
const extractHostname = (url) => {
  try {
    return new URL(url).hostname;
  } catch {
    return 'unknown';
  }
};

/**
 * Agrega la portada del PDF con información general de la auditoría.
 * @param {jsPDF} doc - Instancia de jsPDF
 * @param {Object} data - Datos de la portada
 */
const addCoverPage = (doc, { targetUrl, baseDomain, createdAt, globalScore, severityCounts, totalFindings, techStack }) => {
  doc.setFillColor(...BRAND_COLOR);
  doc.rect(0, 0, PAGE.WIDTH, 80, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFontSize(28);
  doc.text('Informe de Auditoría', PAGE.MARGIN, 35);
  doc.setFontSize(14);
  doc.text('Plataforma de Auditoría Frontend', PAGE.MARGIN, 50);

  doc.setTextColor(0, 0, 0);
  doc.setFontSize(12);
  let y = 100;

  doc.text(`URL: ${targetUrl}`, PAGE.MARGIN, y);
  y += 10;
  doc.text(`Dominio: ${baseDomain}`, PAGE.MARGIN, y);
  y += 10;
  doc.text(`Fecha: ${new Date(createdAt).toLocaleString('es-CO')}`, PAGE.MARGIN, y);
  y += 10;
  doc.text(`Puntuación Global: ${globalScore?.toFixed(1) ?? '—'}`, PAGE.MARGIN, y);
  y += 10;
  doc.text(`Total Hallazgos: ${totalFindings}`, PAGE.MARGIN, y);
  y += 15;

  const frameworks = techStack.frameworks || [];
  const server = techStack.server || [];
  if (frameworks.length > 0 || server.length > 0) {
    doc.text(`Stack: ${[...frameworks, ...server].join(', ')}`, PAGE.MARGIN, y);
    y += 15;
  }

  doc.setFontSize(10);
  Object.entries(severityCounts).forEach(([sev, count]) => {
    doc.text(`${SEVERITY_LABELS[sev]}: ${count}`, PAGE.MARGIN, y);
    y += 7;
  });
};

/**
 * Agrega la sección de resumen ejecutivo.
 * @param {jsPDF} doc - Instancia de jsPDF
 * @param {Object} data - Datos del resumen
 */
const addExecutiveSummary = (doc, { agentResults, globalScore, severityCounts, totalFindings }) => {
  doc.addPage();
  doc.setFontSize(18);
  doc.setTextColor(...BRAND_COLOR);
  doc.text('Resumen Ejecutivo', PAGE.MARGIN, 25);

  doc.setTextColor(0, 0, 0);
  doc.setFontSize(11);
  let y = 40;

  doc.text(`Puntuación Global: ${globalScore?.toFixed(1) ?? '—'} / 100`, PAGE.MARGIN, y);
  y += 10;
  doc.text(`Total de Hallazgos: ${totalFindings}`, PAGE.MARGIN, y);
  y += 15;

  const completedAgents = agentResults.filter((r) => r.status === 'completed');
  if (completedAgents.length > 0) {
    doc.autoTable({
      startY: y,
      head: [['Agente', 'Puntuación', 'Hallazgos']],
      body: completedAgents.map((r) => [
        AGENT_LABELS[r.agentName] || r.agentName,
        r.agentScore?.toFixed(1) ?? '—',
        r.findings?.length ?? 0,
      ]),
      ...TABLE_STYLES,
    });
  }
};

/**
 * Agrega la sección de páginas descubiertas.
 * @param {jsPDF} doc - Instancia de jsPDF
 * @param {Array<Object>} pages - Páginas descubiertas
 */
const addDiscoveredPages = (doc, pages) => {
  if (pages.length === 0) return;

  doc.addPage();
  doc.setFontSize(18);
  doc.setTextColor(...BRAND_COLOR);
  doc.text('Páginas Descubiertas', PAGE.MARGIN, 25);

  doc.autoTable({
    startY: 35,
    head: [['#', 'URL', 'Título']],
    body: pages.map((p, i) => [i + 1, p.url, p.title || '—']),
    ...TABLE_STYLES,
  });
};

/**
 * Agrega hallazgos por cada agente completado.
 * @param {jsPDF} doc - Instancia de jsPDF
 * @param {Array<Object>} agentResults - Resultados de agentes
 */
const addAgentFindings = (doc, agentResults) => {
  const completed = agentResults.filter((r) => r.status === 'completed');

  completed.forEach((result) => {
    if (!result.findings || result.findings.length === 0) return;

    doc.addPage();
    doc.setFontSize(16);
    doc.setTextColor(...BRAND_COLOR);
    doc.text(`${AGENT_LABELS[result.agentName] || result.agentName} — Hallazgos`, PAGE.MARGIN, 25);

    doc.setFontSize(10);
    doc.setTextColor(0, 0, 0);
    doc.text(`Puntuación: ${result.agentScore?.toFixed(1) ?? '—'}`, PAGE.MARGIN, 35);

    doc.autoTable({
      startY: 42,
      head: [['ID', 'Severidad', 'Descripción', 'Recomendación']],
      body: result.findings.map((f) => [
        f.findingId,
        SEVERITY_LABELS[f.severity] || f.severity,
        f.description,
        f.recommendation || '—',
      ]),
      ...TABLE_STYLES,
      columnStyles: {
        2: { cellWidth: 70 },
        3: { cellWidth: 60 },
      },
    });
  });
};

/**
 * Agrega sección de cabeceras de seguridad y pruebas de inyección.
 * @param {jsPDF} doc - Instancia de jsPDF
 * @param {Array<Object>} agentResults - Resultados de agentes
 */
const addSecuritySection = (doc, agentResults) => {
  const secResult = agentResults.find((r) => r.agentName === 'security' && r.status === 'completed');
  if (!secResult) return;

  const headers = secResult.summary?.headers;
  if (headers && headers.length > 0) {
    doc.addPage();
    doc.setFontSize(16);
    doc.setTextColor(...BRAND_COLOR);
    doc.text('Cabeceras de Seguridad', PAGE.MARGIN, 25);

    doc.autoTable({
      startY: 35,
      head: [['Cabecera', 'Valor', 'Estado']],
      body: headers.map((h) => [h.header, h.value || '—', h.status]),
      ...TABLE_STYLES,
    });
  }

  const injections = secResult.summary?.injectionTests;
  if (injections && injections.length > 0) {
    const startY = doc.lastAutoTable?.finalY ? doc.lastAutoTable.finalY + 15 : 35;
    doc.setFontSize(14);
    doc.setTextColor(...BRAND_COLOR);
    doc.text('Pruebas de Inyección', PAGE.MARGIN, startY);

    doc.autoTable({
      startY: startY + 10,
      head: [['Tipo', 'Payload', 'Resultado']],
      body: injections.map((t) => [t.type, t.payload, t.result]),
      ...TABLE_STYLES,
    });
  }
};

/**
 * Agrega sección de tarjetas de rendimiento.
 * @param {jsPDF} doc - Instancia de jsPDF
 * @param {Array<Object>} agentResults - Resultados de agentes
 */
const addPerformanceSection = (doc, agentResults) => {
  const perfResult = agentResults.find((r) => r.agentName === 'performance' && r.status === 'completed');
  if (!perfResult?.summary?.pages) return;

  doc.addPage();
  doc.setFontSize(16);
  doc.setTextColor(...BRAND_COLOR);
  doc.text('Rendimiento — Core Web Vitals', PAGE.MARGIN, 25);

  const metrics = ['lcp', 'cls', 'fcp', 'tti'];
  const body = perfResult.summary.pages.map((p) => {
    const row = [p.url || p.pageUrl || '—'];
    metrics.forEach((m) => {
      const metric = p.metrics?.[m] || p[m];
      row.push(metric ? `${metric.value} (${metric.rating})` : '—');
    });
    return row;
  });

  doc.autoTable({
    startY: 35,
    head: [['Página', 'LCP', 'CLS', 'FCP', 'TTI']],
    body,
    ...TABLE_STYLES,
  });
};

/**
 * Agrega capturas de pantalla al PDF.
 * @param {jsPDF} doc - Instancia de jsPDF
 * @param {Array<Object>} pages - Páginas con capturas base64
 */
const addScreenshots = (doc, pages) => {
  const withScreenshots = pages.filter((p) => p.screenshotBase64);
  if (withScreenshots.length === 0) return;

  doc.addPage();
  doc.setFontSize(16);
  doc.setTextColor(...BRAND_COLOR);
  doc.text('Capturas de Pantalla', PAGE.MARGIN, 25);

  let y = 35;
  withScreenshots.forEach((page) => {
    if (y + 90 > PAGE.HEIGHT - PAGE.MARGIN) {
      doc.addPage();
      y = 25;
    }

    try {
      doc.setFontSize(9);
      doc.setTextColor(0, 0, 0);
      doc.text(page.title || page.url, PAGE.MARGIN, y);
      y += 5;
      doc.addImage(`data:image/png;base64,${page.screenshotBase64}`, 'PNG', PAGE.MARGIN, y, PAGE.CONTENT_WIDTH, 80);
      y += 90;
    } catch {
      y += 10;
    }
  });
};

/**
 * Agrega sección de recomendaciones priorizadas P1–P4.
 * @param {jsPDF} doc - Instancia de jsPDF
 * @param {Array<Object>} agentResults - Resultados de agentes
 */
const addRecommendations = (doc, agentResults) => {
  const allFindings = agentResults.flatMap((r) => r.findings || []);
  const withRec = allFindings.filter((f) => f.recommendation);
  if (withRec.length === 0) return;

  doc.addPage();
  doc.setFontSize(16);
  doc.setTextColor(...BRAND_COLOR);
  doc.text('Recomendaciones', PAGE.MARGIN, 25);

  const grouped = {};
  withRec.forEach((f) => {
    const p = PRIORITY_MAP[f.severity] || 'P4';
    if (!grouped[p]) grouped[p] = [];
    grouped[p].push(f);
  });

  const rows = [];
  ['P1', 'P2', 'P3', 'P4'].forEach((priority) => {
    (grouped[priority] || []).forEach((f) => {
      rows.push([priority, f.findingId, SEVERITY_LABELS[f.severity] || f.severity, f.recommendation]);
    });
  });

  doc.autoTable({
    startY: 35,
    head: [['Prioridad', 'ID', 'Severidad', 'Recomendación']],
    body: rows,
    ...TABLE_STYLES,
    columnStyles: {
      3: { cellWidth: 90 },
    },
  });
};
