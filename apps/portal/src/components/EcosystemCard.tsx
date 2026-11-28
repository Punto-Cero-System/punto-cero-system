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
    <article className="ecosystem-card" aria-label={`Tarjeta ecosistema - ${card.title}`}>
      <h4 className="ecosystem-card-title">{card.title}</h4>
      <p className="ecosystem-card-description">{card.description}</p>
      <p className="ecosystem-card-status">({card.status})</p>
    </article>
  );
}
