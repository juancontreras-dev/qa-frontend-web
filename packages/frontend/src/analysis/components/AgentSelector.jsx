import React, { useEffect } from 'react';

/**
 * Lista de agentes disponibles con metadata para las cards.
 * @type {Array<{key: string, label: string, description: string, icon: string}>}
 */
const AGENTS = [
  {
    key: 'frontend_findings',
    label: 'Hallazgos Frontend',
    description: 'Detecta errores de HTML, CSS y buenas prácticas de desarrollo frontend.',
    icon: 'fa-solid fa-code',
  },
  {
    key: 'accessibility',
    label: 'Accesibilidad',
    description: 'Evalúa cumplimiento WCAG y accesibilidad para usuarios con discapacidad.',
    icon: 'fa-solid fa-universal-access',
  },
  {
    key: 'security',
    label: 'Seguridad',
    description: 'Analiza vulnerabilidades XSS, CSRF, headers y configuración de seguridad.',
    icon: 'fa-solid fa-shield-halved',
  },
  {
    key: 'performance',
    label: 'Rendimiento',
    description: 'Mide tiempos de carga, Core Web Vitals y optimización de recursos.',
    icon: 'fa-solid fa-gauge-high',
  },
  {
    key: 'design_system',
    label: 'Design System',
    description: 'Verifica cumplimiento del sistema de diseño corporativo y consistencia visual.',
    icon: 'fa-solid fa-palette',
  },
];

const STORAGE_KEY = 'audit-agent-selection';

/**
 * Carga la selección de agentes desde sessionStorage.
 * @returns {string[]} Array de claves de agentes seleccionados
 */
export const loadSelection = () => {
  try {
    const stored = sessionStorage.getItem(STORAGE_KEY);
    if (stored) return JSON.parse(stored);
  } catch {
    /* ignorar errores de parsing */
  }
  return ['frontend_findings'];
};

/**
 * Componente de selección de agentes con cards interactivas sb-ui.
 * Cada agente se presenta como una card con badge de estado (seleccionado/no seleccionado).
 * Incluye opción "Seleccionar Todos" y persistencia en sessionStorage.
 * @param {Object} props
 * @param {string[]} props.selected - Agentes seleccionados actualmente
 * @param {Function} props.onChange - Callback con el nuevo array de seleccionados
 * @returns {React.ReactElement} Grid de cards de agentes
 */
const AgentSelector = ({ selected, onChange }) => {
  const allSelected = selected.length === AGENTS.length;

  useEffect(() => {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(selected));
  }, [selected]);

  /**
   * Alterna la selección de todos los agentes.
   */
  const handleToggleAll = () => {
    onChange(allSelected ? [] : AGENTS.map((a) => a.key));
  };

  /**
   * Alterna la selección de un agente individual.
   * @param {string} key - Clave del agente
   */
  const handleToggle = (key) => {
    const next = selected.includes(key)
      ? selected.filter((k) => k !== key)
      : [...selected, key];
    onChange(next);
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
        <h3 className="sb-ui-heading-h5">Agentes de Análisis</h3>
        <button
          type="button"
          className={`sb-ui-button sb-ui-button--small ${allSelected ? 'sb-ui-button--secondary' : 'sb-ui-button--primary sb-ui-button--fill'}`}
          onClick={handleToggleAll}
        >
          {allSelected ? 'Deseleccionar Todos' : 'Seleccionar Todos'}
        </button>
      </div>

      <div
        className="sb-ui-grid-cols-auto-fit"
        style={{ gap: '1rem' }}
      >
        {AGENTS.map((agent) => {
          const isSelected = selected.includes(agent.key);

          return (
            <div
              key={agent.key}
              className={`sb-ui-card sb-ui-card--outlined sb-ui-card--interactive`}
              role="checkbox"
              aria-checked={isSelected}
              aria-label={`${agent.label} — ${isSelected ? 'seleccionado' : 'no seleccionado'}`}
              tabIndex={0}
              onClick={() => handleToggle(agent.key)}
              onKeyDown={(e) => {
                if (e.key === ' ' || e.key === 'Enter') {
                  e.preventDefault();
                  handleToggle(agent.key);
                }
              }}
              style={{
                borderColor: isSelected
                  ? 'var(--sb-ui-color-primary-base, #038450)'
                  : undefined,
                borderWidth: isSelected ? '2px' : undefined,
              }}
            >
              <div className="sb-ui-card__body">
                <div className="sb-ui-card__content">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                      <i
                        className={agent.icon}
                        style={{ color: isSelected ? 'var(--sb-ui-color-primary-base, #038450)' : 'var(--sb-ui-color-grayscale-base, #9b9b9b)' }}
                        aria-hidden="true"
                      />
                      <span className="sb-ui-card__title">{agent.label}</span>
                    </div>
                    <span
                      className="sb-ui-card__badge"
                      style={{
                        backgroundColor: isSelected
                          ? 'var(--sb-ui-color-feedback-success-L100, #69c17d)'
                          : 'var(--sb-ui-color-grayscale-L300, #f5f5f5)',
                        color: isSelected
                          ? 'var(--sb-ui-color-primary-D100, #05794a)'
                          : 'var(--sb-ui-color-grayscale-D200, #5b5b5b)',
                        position: 'static',
                      }}
                    >
                      <i
                        className={isSelected ? 'fa-solid fa-check' : 'fa-solid fa-plus'}
                        aria-hidden="true"
                        style={{ fontSize: '0.625rem' }}
                      />
                      {isSelected ? 'Activo' : 'Inactivo'}
                    </span>
                  </div>
                  <p className="sb-ui-card__description">{agent.description}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

    </div>
  );
};

export default AgentSelector;
