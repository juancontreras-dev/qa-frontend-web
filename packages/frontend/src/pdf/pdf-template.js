/**
 * Constantes y helpers para la generación de PDF de informes de auditoría.
 * @module pdf-template
 */

/** Dimensiones de página A4 en puntos (jsPDF) */
export const PAGE = {
  WIDTH: 210,
  HEIGHT: 297,
  MARGIN: 15,
  CONTENT_WIDTH: 180,
};

/** Etiquetas en español para los nombres de agentes */
export const AGENT_LABELS = {
  frontend_findings: 'Hallazgos Frontend',
  accessibility: 'Accesibilidad',
  security: 'Seguridad',
  performance: 'Rendimiento',
  design_system: 'Design System',
};

/** Etiquetas en español para niveles de severidad */
export const SEVERITY_LABELS = {
  critical: 'Crítico',
  high: 'Alto',
  medium: 'Medio',
  low: 'Bajo',
  informative: 'Informativo',
};

/** Colores RGB por nivel de severidad */
export const SEVERITY_COLORS = {
  critical: [220, 53, 69],
  high: [232, 93, 117],
  medium: [255, 193, 7],
  low: [23, 162, 184],
  informative: [108, 117, 125],
};

/** Colores RGB por estado de cabecera/métrica */
export const STATUS_COLORS = {
  PASS: [40, 167, 69],
  WARN: [255, 193, 7],
  FAIL: [220, 53, 69],
};

/** Color principal de la marca Seguros Bolívar */
export const BRAND_COLOR = [0, 102, 204];

/** Mapeo de severidad a prioridad de recomendación */
export const PRIORITY_MAP = {
  critical: 'P1',
  high: 'P2',
  medium: 'P3',
  low: 'P4',
  informative: 'P4',
};

/** Estilos base para tablas jspdf-autotable */
export const TABLE_STYLES = {
  headStyles: {
    fillColor: BRAND_COLOR,
    textColor: [255, 255, 255],
    fontSize: 9,
    fontStyle: 'bold',
  },
  bodyStyles: {
    fontSize: 8,
    cellPadding: 3,
  },
  alternateRowStyles: {
    fillColor: [245, 245, 245],
  },
  margin: { left: PAGE.MARGIN, right: PAGE.MARGIN },
};

/** Secciones del PDF en orden de generación */
export const PDF_SECTIONS = [
  'cover',
  'executive-summary',
  'discovered-pages',
  'agent-findings',
  'security-headers',
  'injection-tests',
  'performance-cards',
  'screenshots',
  'recommendations',
];

/**
 * Agrega conteos de severidad de todos los agentes.
 * @param {Array<Object>} agentResults - Resultados de agentes
 * @returns {{critical: number, high: number, medium: number, low: number, informative: number}} Conteos agregados
 */
export const aggregateSeverityCounts = (agentResults = []) => {
  const counts = { critical: 0, high: 0, medium: 0, low: 0, informative: 0 };
  agentResults.forEach((r) => {
    (r.findings || []).forEach((f) => {
      counts[f.severity] = (counts[f.severity] || 0) + 1;
    });
  });
  return counts;
};

/**
 * Obtiene el total de hallazgos de todos los agentes.
 * @param {Array<Object>} agentResults - Resultados de agentes
 * @returns {number} Total de hallazgos
 */
export const getTotalFindings = (agentResults = []) => {
  return agentResults.reduce((sum, r) => sum + (r.findings?.length || 0), 0);
};
