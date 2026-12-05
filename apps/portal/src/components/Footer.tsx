import type { ReactElement } from 'react';
import { Link } from 'react-router-dom';

export function Footer(): ReactElement {
  return (
    <footer className="footer-portal" aria-label="Pie de página del portal">
      <div className="footer-container">
        <div className="footer-section footer-links">
          <h4>Enlaces</h4>
          <ul className="footer-links-list">
            <li>
              <Link to="/">Inicio</Link>
            </li>
            <li>
              <Link to="/contact">Contacto</Link>
            </li>
          </ul>
        </div>
        <div className="footer-section footer-legal">
          <h4>Legal</h4>
          <ul className="footer-links-list">
            <li>
              <Link to="/legal">Legal</Link>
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
