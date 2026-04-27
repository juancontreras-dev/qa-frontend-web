import React, { useState, useEffect } from 'react';

/**
 * Lista de agentes disponibles con sus claves y etiquetas en español.
 * @type {Array<{key: string, label: string}>}
 */
const AGENTS = [
  { key: 'frontend_findings', label: 'Hallazgos Frontend' },
  { key: 'accessibility', label: 'Accesibilidad' },
  { key: 'security', label: 'Seguridad' },
  { key: 'performance', label: 'Rendimiento' },
  { key: 'design_system', label: 'Design System' },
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
  return AGENTS.map((a) => a.key);
};

/**
 * Componente de selección de agentes con checkboxes sb-ui.
 * Incluye opción "Seleccionar Todos" y persistencia en sessionStorage.
 * @param {Object} props
 * @param {string[]} props.selected - Agentes seleccionados actualmente
 * @param {Function} props.onChange - Callback con el nuevo array de seleccionados
 * @returns {React.ReactElement} Panel de checkboxes de agentes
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
    <div className="sb-ui-card">
      <div className="sb-ui-card__header">
        <h3 className="sb-ui-card__title">Agentes de Análisis</h3>
      </div>
      <div className="sb-ui-card__body">
        <div className="sb-ui-checkbox-container" style={{ marginBottom: '0.75rem' }}>
          <label className="sb-ui-checkbox">
            <input
              type="checkbox"
              checked={allSelected}
              onChange={handleToggleAll}
            />
            <span className="sb-ui-checkbox__label">Seleccionar Todos</span>
          </label>
        </div>
        {AGENTS.map((agent) => (
          <div className="sb-ui-checkbox-container" key={agent.key}>
            <label className="sb-ui-checkbox">
              <input
                type="checkbox"
                checked={selected.includes(agent.key)}
                onChange={() => handleToggle(agent.key)}
              />
              <span className="sb-ui-checkbox__label">{agent.label}</span>
            </label>
          </div>
        ))}
      </div>
    </div>
  );
};

export default AgentSelector;
