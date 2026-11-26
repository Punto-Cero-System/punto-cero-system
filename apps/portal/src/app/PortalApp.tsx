import { useEffect, useState, type MouseEvent, type ReactElement } from 'react';
import { EcosystemCard } from '../components/EcosystemCard';
import { Footer } from '../components/Footer';
import { Header } from '../components/Header';
import { Navigation } from '../components/Navigation';
import { HomePage } from '../pages/HomePage';

const ecosystemCards = [
  { key: 'system', title: 'System', description: 'La plataforma que coordina capacidades y espacios de trabajo.', status: 'Fundación del ecosistema' },
  { key: 'one', title: 'One', description: 'Una puerta de entrada a las experiencias Punto Cero.', status: 'En preparación' },
  { key: 'business', title: 'Business', description: 'Herramientas para organizaciones y equipos.', status: 'Piloto en preparación' },
  { key: 'legal', title: 'Legal', description: 'Un sector del ecosistema Punto Cero.', status: 'En preparación' },
  { key: 'medical', title: 'Medical', description: 'Un sector del ecosistema Punto Cero.', status: 'En preparación' },
  { key: 'ai', title: 'AI', description: 'Capacidades inteligentes bajo supervisión y contexto.', status: 'En preparación' },
];

function PageLayout({ children }: { children: ReactElement }): ReactElement {
  return (
    <>
      <Header />
      <Navigation />
      {children}
      <Footer />
    </>
  );
}

function AccessPage({ mode }: { mode: 'login' | 'register' }): ReactElement {
  const isLogin = mode === 'login';

  return (
    <main className="page-content narrow-content">
      <p className="eyebrow">Acceso anticipado</p>
      <h2>{isLogin ? 'Iniciar sesión' : 'Solicitar acceso piloto'}</h2>
      <p className="page-intro">
        {isLogin
          ? 'El acceso de usuarios todavía no está habilitado.'
          : 'Estamos preparando el primer piloto de Punto Cero System.'}
      </p>
      <p className="notice">
        Esta página es una vista previa. El registro y la autenticación aún no están activos.
      </p>
      <a className="button button-primary" href="/contact">
        Solicitar acceso piloto
      </a>
    </main>
  );
}

function EcosystemPage(): ReactElement {
  return (
    <main className="page-content">
      <p className="eyebrow">Una plataforma coordinada</p>
      <h2>El ecosistema Punto Cero</h2>
      <p className="page-intro">
        System coordina la base; workspaces organizan el trabajo y las verticales acercan
        capacidades a cada contexto.
      </p>
      <div className="ecosystem-cards-grid">
        {ecosystemCards.map((card) => (
          <EcosystemCard key={card.key} card={card} />
        ))}
      </div>
    </main>
  );
}

function BusinessPage(): ReactElement {
  return (
    <main className="page-content narrow-content">
      <p className="eyebrow">Piloto B2B</p>
      <h2>Business</h2>
      <p className="page-intro">
        Estamos definiendo con organizaciones piloto un primer flujo de trabajo comercial
        que entregue un resultado claro y verificable.
      </p>
      <p className="notice">
        Esta vista presenta la dirección del piloto. Las operaciones todavía no están activas.
      </p>
      <a className="button button-primary" href="/contact">
        Solicitar acceso piloto
      </a>
    </main>
  );
}

function ContactPage(): ReactElement {
  return (
    <main className="page-content narrow-content">
      <p className="eyebrow">Primeros pasos</p>
      <h2>Solicitar acceso piloto</h2>
      <p className="page-intro">
        Punto Cero System está preparando su primera experiencia para organizaciones piloto.
      </p>
      <p className="notice">
        El canal de solicitudes se habilitará próximamente. No se envían ni almacenan datos
        desde esta vista previa.
      </p>
    </main>
  );
}

function NotFoundPage(): ReactElement {
  return (
    <main className="page-content narrow-content">
      <p className="eyebrow">404</p>
      <h2>Página no encontrada</h2>
      <a className="text-link" href="/">Volver al inicio</a>
    </main>
  );
}

function getPage(path: string): ReactElement {
  switch (path.replace(/\/+$/, '') || '/') {
    case '/':
      return <HomePage />;
    case '/login':
      return <AccessPage mode="login" />;
    case '/register':
      return <AccessPage mode="register" />;
    case '/ecosystem':
      return <EcosystemPage />;
    case '/business':
      return <BusinessPage />;
    case '/contact':
      return <ContactPage />;
    default:
      return <NotFoundPage />;
  }
}

export function PortalApp(): ReactElement {
  const [path, setPath] = useState(window.location.pathname);

  useEffect(() => {
    const handlePopState = (): void => setPath(window.location.pathname);
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleNavigation = (event: MouseEvent<HTMLDivElement>): void => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const link = target.closest('a');
    if (!link || link.target || link.origin !== window.location.origin) return;

    const nextPath = link.pathname;
    if (nextPath === window.location.pathname) return;

    event.preventDefault();
    window.history.pushState(null, '', link.href);
    setPath(nextPath);
    window.scrollTo(0, 0);
  };

  return (
    <div className="site-shell" onClick={handleNavigation}>
      <PageLayout>{getPage(path)}</PageLayout>
    </div>
  );
}
