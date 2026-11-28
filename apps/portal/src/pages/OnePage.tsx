import type { ReactElement } from 'react';
import { Header } from '../components/Header';
import { Navigation } from '../components/Navigation';
import { Footer } from '../components/Footer';

export function OnePage(): ReactElement {
  return (
    <main className="page-one" aria-label="Página referencia One">
      <Header />
      <Navigation />
      <section className="page-content" aria-label="one-content">
        <h2 className="page-title">One - Referencia Conceptual</h2>
        <p className="page-intro">
          Referencia conceptual dentro del ecosistema Punto Cero System.
          Este espacio está reservado para la definición y consideración futura.
        </p>
        <ul className="one-features">
          <li>
            <strong>Estado:</strong> Reservado
          </li>
          <li>
            <strong>Propósito:</strong> Referencia conceptual del ecosistema
          </li>
          <li>
            <strong>Acceso:</strong> Información pública, sin modificaciones
          </li>
        </ul>
        <p className="one-disclaimer">
          Espacio reservado según diseño FASE B.1. Sin implementación vertical.
        </p>
      </section>
      <Footer />
    </main>
  );
}
