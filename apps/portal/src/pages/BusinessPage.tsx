import type { ReactElement } from 'react';
import { Header } from '../components/Header';
import { Navigation } from '../components/Navigation';
import { Footer } from '../components/Footer';

export function BusinessPage(): ReactElement {
  return (
    <main className="page-business" aria-label="Página sector Business">
      <Header />
      <Navigation />
      <section className="page-content" aria-label="business-content">
        <h2 className="page-title">Sector Business</h2>
        <p className="page-intro">
          Información sector Business - nivel público S4.
        </p>
        <ul className="business-info">
          <li>
            <strong>Clasificación:</strong> Información reservada S4
          </li>
          <li>
            <strong>Acceso:</strong> Público, lectura solamente
          </li>
          <li>
            <strong>Propósito:</strong> Referencia institucional
          </li>
        </ul>
        <p className="business-disclaimer">
          Información reservada según clasificación S4. Sin datos internos.
        </p>
      </section>
      <Footer />
    </main>
  );
}
