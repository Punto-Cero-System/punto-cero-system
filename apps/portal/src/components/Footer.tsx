/**
 * Footer - Pie de página del portal público.
 * Enlaces legales, política y datos de contacto básicos.
 * Solo lectura, sin indicadores de sesión ni autenticación.
 *
 * Responsibility: Footer institutional links, basic contact info.
 * @version 0.1.0
 */
import type { ReactElement } from 'react';

export function Footer(): ReactElement {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <a className="footer-brand" href="/">Punto Cero System</a>
        <p>Un ecosistema coordinado para capacidades, workspaces y sectores.</p>
        <span>© {new Date().getFullYear()} Punto Cero System</span>
      </div>
    </footer>
  );
}
