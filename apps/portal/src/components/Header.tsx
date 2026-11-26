/**
 * Header - Barra de encabezado del portal público.
 * Contiene el logo institucional y título del sistema.
 *
 * Responsibility: Header visual identification, no authentication.
 * @version 0.1.0
 */
import type { ReactElement } from 'react';

export function Header(): ReactElement {
  return (
    <header className="site-header">
      <div className="header-inner">
        <a className="brand" href="/" aria-label="Punto Cero System, inicio">
          <span className="brand-mark" aria-hidden="true">P0</span>
          <span>
            <strong>Punto Cero</strong>
            <small>System</small>
          </span>
        </a>
        <a className="header-cta" href="/contact">Solicitar acceso piloto</a>
      </div>
    </header>
  );
}
