import React from 'react';
import { NavLink, Outlet } from 'react-router-dom';

/**
 * Shell de navegación principal de la aplicación.
 * Renderiza la barra de navegación con enlaces sb-ui y el contenido de la ruta activa.
 * @returns {React.ReactElement} Layout con navegación y Outlet
 */
const Layout = () => {
  return (
    <div className="sb-ui-layout">
      <nav className="sb-ui-navbar">
        <div className="sb-ui-navbar__brand">
          <span className="sb-ui-navbar__title">Auditoría Frontend</span>
        </div>
        <ul className="sb-ui-navbar__nav">
          <li className="sb-ui-navbar__item">
            <NavLink
              to="/"
              end
              className={({ isActive }) =>
                `sb-ui-navbar__link ${isActive ? 'sb-ui-navbar__link--active' : ''}`
              }
            >
              Análisis
            </NavLink>
          </li>
          <li className="sb-ui-navbar__item">
            <NavLink
              to="/domains"
              className={({ isActive }) =>
                `sb-ui-navbar__link ${isActive ? 'sb-ui-navbar__link--active' : ''}`
              }
            >
              Dominios
            </NavLink>
          </li>
        </ul>
      </nav>
      <main className="sb-ui-layout__content">
        <Outlet />
      </main>
    </div>
  );
};

export default Layout;
