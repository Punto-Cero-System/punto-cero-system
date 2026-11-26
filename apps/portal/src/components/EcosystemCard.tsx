/**
 * EcosystemCard - Tarjeta de referencia del ecosistema.
 * Muestra información placeholder de un sector o referencia del ecosistema.
 * Solo visual, sin lógica vertical ni contenido interno Legal/Medical/Business.
 *
 * Responsibility: Display ecosystem card placeholder, S4 activable.
 * @version 0.1.0
 */
import type { ReactElement } from 'react';

export interface EcosystemCardProps {
  card: {
    key: string;
    title: string;
    description: string;
    status: string;
  };
}

export function EcosystemCard({ card }: EcosystemCardProps): ReactElement {
  return (
    <article className="ecosystem-card">
      <p className="card-status">{card.status}</p>
      <h3 className="ecosystem-card-title">{card.title}</h3>
      <p className="ecosystem-card-description">{card.description}</p>
    </article>
  );
}
