/**
 * HomePage - Página principal del portal público.
 * Presentación Punto Cero System, propósito del ecosistema,
 * explicación de Core L1 y tarjetas de ecosistema.
 *
 * Responsibility: Public-facing homepage, S4 activable.
 * No contiene lógica vertical ni auth propia.
 * @version 0.1.0
 */
import type { ReactElement } from 'react';
import { EcosystemCard } from '../components/EcosystemCard';

const EcosystemCardsData = [
  { key: 'system', title: 'System', description: 'La base coordinada del ecosistema Punto Cero.', status: 'Fundación' },
  { key: 'one', title: 'One', description: 'Una entrada a las experiencias Punto Cero.', status: 'En preparación' },
  { key: 'business', title: 'Business', description: 'Workspaces para organizaciones y equipos.', status: 'Piloto en preparación' },
  { key: 'legal', title: 'Legal', description: 'Un sector del ecosistema.', status: 'En preparación' },
  { key: 'medical', title: 'Medical', description: 'Un sector del ecosistema.', status: 'En preparación' },
  { key: 'ai', title: 'AI', description: 'Capacidades inteligentes con supervisión.', status: 'En preparación' },
];

export function HomePage(): ReactElement {
  return (
    <main>
      <section className="hero">
        <div className="hero-copy">
          <p className="eyebrow">Una plataforma. Múltiples posibilidades.</p>
          <h1>Punto Cero System</h1>
          <p className="hero-lede">
            Un ecosistema coordinado donde los workspaces ponen capacidades al servicio
            de personas y organizaciones.
          </p>
          <div className="hero-actions">
            <a className="button button-primary" href="/contact">Solicitar acceso piloto</a>
            <a className="button button-secondary" href="/ecosystem">Explorar el ecosistema</a>
          </div>
          <p className="hero-note">Acceso piloto en preparación · Sin registro público todavía</p>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <div className="orbit orbit-outer" />
          <div className="orbit orbit-inner" />
          <div className="orbit-core"><span>P0</span></div>
          <span className="orbit-label label-system">SYSTEM</span>
          <span className="orbit-label label-workspaces">WORKSPACES</span>
          <span className="orbit-label label-capabilities">CAPABILITIES</span>
        </div>
      </section>
      <section className="section ecosystem-section">
        <div className="section-heading">
          <div>
            <p className="eyebrow">El ecosistema</p>
            <h2>Una base. Diferentes espacios para operar.</h2>
          </div>
          <a className="text-link" href="/ecosystem">Conocer el ecosistema <span aria-hidden="true">→</span></a>
        </div>
        <div className="ecosystem-cards-grid">
          {EcosystemCardsData.map((card) => (
            <EcosystemCard key={card.key} card={card} />
          ))}
        </div>
      </section>
      <section className="pilot-banner">
        <div>
          <p className="eyebrow">Primera etapa</p>
          <h2>Buscamos organizaciones para el piloto B2B.</h2>
          <p>Estamos definiendo con equipos piloto un primer flujo de trabajo útil y verificable.</p>
        </div>
        <a className="button button-light" href="/contact">Solicitar acceso piloto</a>
      </section>
    </main>
  );
}
