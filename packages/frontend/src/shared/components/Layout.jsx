import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';

/**
 * Año actual para el copyright del footer.
 * @type {number}
 */
const CURRENT_YEAR = new Date().getFullYear();

/**
 * Enlaces de navegación principal.
 * @type {Array<{to: string, label: string, icon: string, end?: boolean}>}
 */
const NAV_LINKS = [
  { to: '/', label: 'Análisis', icon: 'fa-solid fa-magnifying-glass-chart', end: true },
  { to: '/domains', label: 'Dominios', icon: 'fa-solid fa-globe' },
];

/**
 * Shell principal de la aplicación con header corporativo y footer.
 * Usa la paleta de Seguros Bolívar: verde primario (#009056) y amarillo secundario (#ffe16f).
 * @returns {React.ReactElement} Layout con header, contenido y footer
 */
const Layout = () => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100dvb' }}>
      <Header />
      <main style={{ flex: 1, paddingBlockStart: '1.5rem', paddingBlockEnd: '2rem' }}>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
};

/**
 * Header corporativo con branding Seguros Bolívar y navegación principal.
 * Fondo verde primario base con acento amarillo secundario.
 * @returns {React.ReactElement} Barra de navegación superior
 */
const Header = () => {
  return (
    <header
      style={{
        backgroundColor: 'var(--sb-ui-color-primary-base, #009056)',
        color: 'var(--sb-ui-color-grayscale-white, #fff)',
        boxShadow: '0 2px 8px rgba(0, 0, 0, 0.15)',
        position: 'sticky',
        top: 0,
        zIndex: 100,
      }}
    >
      {/* Línea de acento amarilla superior */}
      <div
        style={{
          height: '3px',
          background: 'linear-gradient(90deg, var(--sb-ui-color-secondary-base, #ffe16f), var(--sb-ui-color-secondary-D300, #ffce29))',
        }}
        aria-hidden="true"
      />

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          maxWidth: '1280px',
          margin: '0 auto',
          paddingInline: 'clamp(1rem, 2vw, 2rem)',
          paddingBlock: '0.75rem',
        }}
      >
        {/* Branding */}
        <NavLink
          to="/"
          style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', textDecoration: 'none', color: 'inherit' }}
          aria-label="Ir al inicio — Auditoría Frontend"
        >
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              width: '36px',
              height: '36px',
              borderRadius: '8px',
              backgroundColor: 'var(--sb-ui-color-grayscale-white, #fff)',
              flexShrink: 0,
              overflow: 'hidden',
            }}
          >
            <img
              src="https://www.segurosbolivar.com/favicon.ico"
              alt="Seguros Bolívar"
              width="24"
              height="24"
              style={{ objectFit: 'contain' }}
              onError={(e) => {
                e.currentTarget.style.display = 'none';
                e.currentTarget.parentElement.innerHTML = '<i class="fa-solid fa-shield-halved" style="font-size:1.125rem;color:var(--sb-ui-color-primary-base,#009056)" aria-hidden="true"></i>';
              }}
            />
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', lineHeight: 1.2 }}>
            <span
              style={{
                fontWeight: 700,
                fontSize: 'clamp(1rem, 1.5vw, 1.25rem)',
                letterSpacing: '-0.01em',
              }}
            >
              Auditoría Frontend
            </span>
            <span
              style={{
                fontSize: '0.6875rem',
                fontWeight: 400,
                opacity: 0.75,
                letterSpacing: '0.02em',
              }}
            >
              Seguros Bolívar — QA Platform
            </span>
          </div>
        </NavLink>

        {/* Navegación */}
        <nav aria-label="Navegación principal">
          <ul
            style={{
              display: 'flex',
              listStyle: 'none',
              margin: 0,
              padding: 0,
              gap: '0.25rem',
            }}
          >
            {NAV_LINKS.map((link) => (
              <li key={link.to}>
                <NavLink
                  to={link.to}
                  end={link.end}
                  style={({ isActive }) => ({
                    display: 'flex',
                    alignItems: 'center',
                    gap: '0.5rem',
                    padding: '0.5rem 1rem',
                    borderRadius: '6px',
                    textDecoration: 'none',
                    fontSize: '0.875rem',
                    fontWeight: isActive ? 600 : 400,
                    color: 'var(--sb-ui-color-grayscale-white, #fff)',
                    backgroundColor: isActive
                      ? 'rgba(255, 255, 255, 0.15)'
                      : 'transparent',
                    transition: 'background-color 0.2s ease',
                  })}
                  onMouseEnter={(e) => {
                    if (!e.currentTarget.classList.contains('active')) {
                      e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.08)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    const isActive = e.currentTarget.getAttribute('aria-current') === 'page';
                    e.currentTarget.style.backgroundColor = isActive
                      ? 'rgba(255, 255, 255, 0.15)'
                      : 'transparent';
                  }}
                >
                  <i className={link.icon} style={{ fontSize: '0.875rem' }} aria-hidden="true" />
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  );
};

/**
 * Footer corporativo con información de Seguros Bolívar.
 * Fondo oscuro con links de navegación secundaria y copyright.
 * @returns {React.ReactElement} Pie de página
 */
const Footer = () => {
  return (
    <footer
      style={{
        backgroundColor: 'var(--sb-ui-color-grayscale-D400, #282828)',
        color: 'var(--sb-ui-color-grayscale-L100, #b9b9b9)',
        fontSize: '0.8125rem',
        lineHeight: 1.5,
      }}
    >
      {/* Línea de acento verde */}
      <div
        style={{
          height: '3px',
          background: 'linear-gradient(90deg, var(--sb-ui-color-primary-base, #009056), var(--sb-ui-color-primary-D400, #0b613e))',
        }}
        aria-hidden="true"
      />

      <div
        style={{
          maxWidth: '1280px',
          margin: '0 auto',
          paddingInline: 'clamp(1rem, 2vw, 2rem)',
          paddingBlock: '2rem',
        }}
      >
        {/* Contenido principal del footer */}
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(min(220px, 100%), 1fr))',
            gap: '2rem',
            marginBlockEnd: '1.5rem',
          }}
        >
          {/* Columna: Marca */}
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBlockEnd: '0.75rem' }}>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '28px',
                  height: '28px',
                  borderRadius: '6px',
                  backgroundColor: 'var(--sb-ui-color-primary-base, #009056)',
                  flexShrink: 0,
                }}
              >
                <i
                  className="fa-solid fa-shield-halved"
                  style={{ fontSize: '0.8125rem', color: 'var(--sb-ui-color-grayscale-white, #fff)' }}
                  aria-hidden="true"
                />
              </div>
              <span style={{ fontWeight: 700, color: 'var(--sb-ui-color-grayscale-white, #fff)', fontSize: '0.9375rem' }}>
                Auditoría Frontend
              </span>
            </div>
            <p style={{ margin: 0, maxWidth: '280px' }}>
              Plataforma de diagnóstico multi-agente para auditoría de calidad en aplicaciones web.
            </p>
          </div>

          {/* Columna: Navegación */}
          <div>
            <h4
              style={{
                margin: '0 0 0.75rem 0',
                fontSize: '0.8125rem',
                fontWeight: 700,
                color: 'var(--sb-ui-color-grayscale-white, #fff)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              Navegación
            </h4>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              {NAV_LINKS.map((link) => (
                <li key={link.to}>
                  <NavLink
                    to={link.to}
                    end={link.end}
                    style={{
                      color: 'var(--sb-ui-color-grayscale-L100, #b9b9b9)',
                      textDecoration: 'none',
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: '0.375rem',
                      transition: 'color 0.2s ease',
                    }}
                    onMouseEnter={(e) => { e.currentTarget.style.color = 'var(--sb-ui-color-secondary-base, #ffe16f)'; }}
                    onMouseLeave={(e) => { e.currentTarget.style.color = 'var(--sb-ui-color-grayscale-L100, #b9b9b9)'; }}
                  >
                    <i className={link.icon} style={{ fontSize: '0.75rem' }} aria-hidden="true" />
                    {link.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>

          {/* Columna: Agentes */}
          <div>
            <h4
              style={{
                margin: '0 0 0.75rem 0',
                fontSize: '0.8125rem',
                fontWeight: 700,
                color: 'var(--sb-ui-color-grayscale-white, #fff)',
                textTransform: 'uppercase',
                letterSpacing: '0.05em',
              }}
            >
              Agentes
            </h4>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '0.375rem' }}>
              {[
                { icon: 'fa-solid fa-code', label: 'Hallazgos Frontend' },
                { icon: 'fa-solid fa-universal-access', label: 'Accesibilidad' },
                { icon: 'fa-solid fa-shield-halved', label: 'Seguridad' },
                { icon: 'fa-solid fa-gauge-high', label: 'Rendimiento' },
                { icon: 'fa-solid fa-palette', label: 'Design System' },
              ].map((agent) => (
                <li key={agent.label} style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
                  <i className={agent.icon} style={{ fontSize: '0.6875rem', width: '14px', textAlign: 'center' }} aria-hidden="true" />
                  {agent.label}
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Separador */}
        <div
          style={{
            borderBlockStart: '1px solid var(--sb-ui-color-grayscale-D300, #414141)',
            paddingBlockStart: '1rem',
            display: 'flex',
            flexWrap: 'wrap',
            justifyContent: 'space-between',
            alignItems: 'center',
            gap: '0.5rem',
          }}
        >
          <span>
            © {CURRENT_YEAR} Seguros Bolívar S.A. — Todos los derechos reservados.
          </span>
          <span style={{ display: 'flex', alignItems: 'center', gap: '0.375rem' }}>
            <span
              style={{
                display: 'inline-block',
                width: '6px',
                height: '6px',
                borderRadius: '50%',
                backgroundColor: 'var(--sb-ui-color-primary-base, #009056)',
              }}
              aria-hidden="true"
            />
            QA Frontend Platform v0.1.0
          </span>
        </div>
      </div>
    </footer>
  );
};

export default Layout;
