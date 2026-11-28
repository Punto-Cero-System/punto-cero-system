import type { ReactElement } from 'react';

const NavigationLinks = [
  { key: 'home', label: 'Inicio', path: '/' },
  { key: 'ecosystem', label: 'Ecosistema', path: '/ecosystem' },
  { key: 'core', label: 'Core', path: '/core' },
  { key: 'one', label: 'One', path: '/one' },
  { key: 'legal', label: 'Legal', path: '/legal' },
  { key: 'medical', label: 'Medical', path: '/medical' },
  { key: 'business', label: 'Business', path: '/business' },
  { key: 'ai', label: 'AI', path: '/ai' },
  { key: 'contact', label: 'Contacto', path: '/contact' },
];

export function Navigation(): ReactElement {
  return (
    <nav className="navigation-portal" aria-label="Navegación principal del portal">
      <ul className="navigation-links">
        {NavigationLinks.map((link) => (
          <li key={link.key} className="navigation-item">
            <a
              href={link.path}
              className="navigation-link"
              rel="noopener noreferrer"
            >
              {link.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
