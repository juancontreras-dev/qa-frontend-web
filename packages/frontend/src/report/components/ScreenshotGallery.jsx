import React from 'react';

/**
 * Galería de capturas de pantalla en formato grid.
 * Muestra imágenes base64 con el título de cada página.
 * @param {Object} props
 * @param {Array<{title: string, screenshotBase64: string, url: string}>} props.pages - Páginas con capturas
 * @returns {React.ReactElement} Grid de capturas de pantalla
 */
const ScreenshotGallery = ({ pages = [] }) => {
  const pagesWithScreenshots = pages.filter((p) => p.screenshotBase64);

  if (pagesWithScreenshots.length === 0) return null;

  return (
    <div className="sb-ui-card" style={{ marginTop: '1.5rem' }}>
      <div className="sb-ui-card__header">
        <h3 className="sb-ui-card__title">Capturas de Pantalla</h3>
      </div>
      <div className="sb-ui-card__body">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: '1rem' }}>
          {pagesWithScreenshots.map((page, idx) => (
            <div key={idx} className="sb-ui-card sb-ui-card--compact">
              <img
                src={`data:image/png;base64,${page.screenshotBase64}`}
                alt={`Captura de ${page.title || page.url}`}
                style={{ width: '100%', borderRadius: '4px' }}
              />
              <div className="sb-ui-card__body">
                <p className="sb-ui-text--caption">{page.title || page.url}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default ScreenshotGallery;
