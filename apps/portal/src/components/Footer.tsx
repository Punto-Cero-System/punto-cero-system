import type { ReactElement } from 'react';

export function Footer(): ReactElement {
  return (
    <footer className="footer-portal" aria-label="Pie de página del portal">
      <div className="footer-container">
        <div className="footer-section footer-links">
          <h4>Enlaces</h4>
          <ul className="footer-links-list">
            <li>
              <a href="/" rel="noopener noreferrer">Inicio</a>
            </li>
            <li>
              <a href="/contact" rel="noopener noreferrer">Contacto</a>
            </li>
          </ul>
        </div>
        <div className="footer-section footer-legal">
          <h4>Legal</h4>
          <ul className="footer-links-list">
            <li>
              <a href="/legal" rel="noopener noreferrer">Legal</a>
            </li>
            <li>
              <a href="/privacy" rel="noopener noreferrer">Política de Privacidad</a>
            </li>
          </ul>
        </div>
        <div className="footer-section footer-contact">
          <h4>Contacto</h4>
          <p>Datos institucionales disponibles en la sección de contacto.</p>
        </div>
      </div>
      <div className="footer-bottom">
        <p className="footer-copyright">
          &copy; {new Date().getFullYear()} Punto Cero System. Todos los derechos reservados.
        </p>
      </div>
    </footer>
  );
}
