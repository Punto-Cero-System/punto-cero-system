/**
 * LegalPage - Página del sector Legal (información reservada S4).
 * Datos públicos generales, sin contenido interno vertical.
 *
 * Responsibility: Legal sector public placeholder, S4 activable.
 * No crea contenido Legal/Medical/Business internamente.
 * @version 0.1.0
 */
import type { ReactElement } from 'react';
import { Header } from '../components/Header';
import { Navigation } from '../components/Navigation';
import { Footer } from '../components/Footer';


export function LegalPage(): ReactElement {
  return (
    <main className="page-legal" aria-label="Página sector Legal">
      <Header />
      <Navigation />
      <section className="page-content" aria-section="legal-content">
        <h2 className="page-title">Sector Legal</h2>
        <p className="page-intro">
          Información sector Legal - nivel público S4.
        </p>
        <ul className="legal-info">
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
        <p className="legal-disclaimer">
          Información reservada según clasificación S4. Sin datos internos.
        </p>
      </section>
      <Footer />
    </main>
  );
}
