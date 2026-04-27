import React, { useState } from 'react';
import { validateUrl } from '../schemas/url-validation.js';

/**
 * Campo de entrada de URL con validación inline al perder foco.
 * Usa clases sb-ui para estilos y muestra errores de validación.
 * @param {Object} props
 * @param {string} props.value - Valor actual de la URL
 * @param {Function} props.onChange - Callback al cambiar el valor
 * @returns {React.ReactElement} Input de URL con validación
 */
const UrlInput = ({ value, onChange }) => {
  const [error, setError] = useState('');

  /**
   * Valida la URL al perder foco del campo.
   */
  const handleBlur = () => {
    if (!value) {
      setError('La URL es requerida');
      return;
    }
    const result = validateUrl(value);
    setError(result.success ? '' : result.error);
  };

  return (
    <div className="sb-ui-input-container">
      <label className="sb-ui-input-label sb-ui-input-label--required" htmlFor="target-url">
        URL Objetivo
      </label>
      <div style={{ position: 'relative' }}>
        <input
          className={`sb-ui-input sb-ui-input--with-icon ${error ? 'sb-ui-input--error' : ''}`}
          type="url"
          id="target-url"
          placeholder="https://ejemplo.com"
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            if (error) setError('');
          }}
          onBlur={handleBlur}
          required
        />
        <span className="sb-ui-input-icon">
          <i className="fa-solid fa-globe"></i>
        </span>
      </div>
      {error && (
        <span className="sb-ui-input-helper sb-ui-input-helper--error">
          <i className="fa-solid fa-circle-xmark"></i> {error}
        </span>
      )}
    </div>
  );
};

export default UrlInput;
