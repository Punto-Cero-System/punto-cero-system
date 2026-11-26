/**
 * Navigation - Navegación principal del portal público.
 * Enlaces a todas las páginas públicas definidas en el diseño FASE B.1.
 *
 * Responsibility: Primary navigation, links to 8 public pages.
 * No contiene lógica de autorización, solo enlaces readonly.
 * @version 0.1.0
 */
import type { ReactElement } from 'react';

const NavigationLinks = [
  { key: 'home', label: 'Inicio', path: '/' },
  { key: 'ecosystem', label: 'Ecosistema', path: '/ecosystem' },
  { key: 'business', label: 'Business', path: '/business' },
  { key: 'login', label: 'Login', path: '/login' },
  { key: 'register', label: 'Registro', path: '/register' },
  { key: 'contact', label: 'Contacto', path: '/contact' },
];

export function Navigation(): ReactElement {
  return (
    <nav className="site-nav" aria-label="Navegación principal">
      <ul>
        {NavigationLinks.map((link) => (
          <li key={link.key}>
            <a href={link.path}>{link.label}</a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
