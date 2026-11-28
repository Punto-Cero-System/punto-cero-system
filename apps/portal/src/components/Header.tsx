import type { ReactElement } from 'react';

export function Header(): ReactElement {
  return (
    <header className="header-portal" aria-label="Header del portal Punto Cero System">
      <div className="header-container">
        <h1 className="header-logo">Punto Cero System</h1>
        <p className="header-slogan">Ecosistema Institucional</p>
      </div>
    </header>
  );
}
