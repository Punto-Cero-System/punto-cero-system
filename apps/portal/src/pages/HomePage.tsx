import type { ReactElement } from 'react';
import { Header } from '../components/Header';
import { Navigation } from '../components/Navigation';
import { Footer } from '../components/Footer';
import { EcosystemCard } from '../components/EcosystemCard';

const EcosystemCardsData = [
  { key: 'one', title: 'One', description: 'Referencia conceptual One - reservado', status: 'placeholder' },
  { key: 'legal', title: 'Legal', description: 'Sector Legal - información reservada S4', status: 'placeholder' },
  { key: 'medical', title: 'Medical', description: 'Sector Medical - información reservada S4', status: 'placeholder' },
  { key: 'business', title: 'Business', description: 'Sector Business - información reservada S4', status: 'placeholder' },
  { key: 'ai', title: 'AI', description: 'Roadmap reference - consideración futura', status: 'placeholder' },
];

export function HomePage(): ReactElement {
  return (
    <main className="home-page" aria-label="Página principal del portal">
      <Header />
      <Navigation />
      <section className="home-hero" aria-label="hero">
        <div className="home-hero-content">
          <h2 className="home-title">Punto Cero System</h2>
          <p className="home-subtitle">Ecosistema institucional coordinado</p>
          <p className="home-description">
            Un punto de encuentro para el descubrimiento del ecosistema,
            la información institucional y los recursos disponibles.
          </p>
        </div>
        <div className="home-ecosystem-overview" aria-label="ecosystem-overview">
          <h3 className="home-ecosystem-title">Propósito del Ecosistema</h3>
          <p className="home-ecosystem-desc">
            El ecosistema Punto Cero System integra múltiples sectores y
            tecnologías bajo una arquitectura unificada, diseñada para
            soporte institucional y descubrimientos de capacidades.
          </p>
        </div>
      </section>
      <section className="core-l1-explanation" aria-label="core-l1">
        <h3 className="core-l1-title">Core L1 v0.1.0 - Información pública</h3>
        <p className="core-l1-desc">
          El Core L1 es la capa foundation independiente del sistema Punto Cero,
          compuesta por 11 contratos frozen en versión 0.1.0. Este núcleo
          proporciona la base estable para todos los componentes del ecosistema,
          con arquitectura read-only y sin modificaciones propias.
        </p>
      </section>
      <section className="ecosystem-cards" aria-label="ecosystem-cards">
        <h3 className="ecosystem-cards-title">Referencias del Ecosistema</h3>
        <div className="ecosystem-cards-grid">
          {EcosystemCardsData.map((card) => (
            <EcosystemCard key={card.key} card={card} />
          ))}
        </div>
      </section>
      <Footer />
    </main>
  );
}
