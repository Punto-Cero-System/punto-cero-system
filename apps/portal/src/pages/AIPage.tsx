import type { ReactElement } from 'react';
import { Header } from '../components/Header';
import { Navigation } from '../components/Navigation';
import { Footer } from '../components/Footer';

export function AIPage(): ReactElement {
  return (
    <main className="page-ai" aria-label="Página AI roadmap">
      <Header />
      <Navigation />
      <section className="page-content" aria-label="ai-content">
        <h2 className="page-title">AI - Roadmap Reference</h2>
        <p className="page-intro">
          Consideración futura de inteligencia artificial dentro del ecosistema
          Punto Cero System. Espacio de referencia para roadmap y evaluación.
        </p>
        <ul className="ai-features">
          <li>
            <strong>Estado:</strong> Consideración futura
          </li>
          <li>
            <strong>Enfoque:</strong> Roadmap de evaluación
          </li>
          <li>
            <strong>Prioridad:</strong> Post-S4 validación
          </li>
        </ul>
        <p className="ai-disclaimer">
          Referencia de roadmap solo. Sin implementación técnica propia.
        </p>
      </section>
      <Footer />
    </main>
  );
}
