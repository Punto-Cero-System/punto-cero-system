import { useEffect, useState, type FormEvent, type MouseEvent, type ReactElement } from 'react';
import { EcosystemCard } from '../components/EcosystemCard';
import { Footer } from '../components/Footer';
import { Header } from '../components/Header';
import { Navigation } from '../components/Navigation';
import { HomePage } from '../pages/HomePage';

const RUNTIME_URL = 'http://localhost:10000';

const ecosystemCards = [
  { key: 'system', title: 'System', description: 'La plataforma que coordina capacidades y espacios de trabajo.', status: 'Fundación del ecosistema' },
  { key: 'one', title: 'One', description: 'Una puerta de entrada a las experiencias Punto Cero.', status: 'En preparación' },
  { key: 'business', title: 'Business', description: 'Herramientas para organizaciones y equipos.', status: 'Piloto en preparación' },
  { key: 'legal', title: 'Legal', description: 'Un sector del ecosistema Punto Cero.', status: 'En preparación' },
  { key: 'medical', title: 'Medical', description: 'Un sector del ecosistema Punto Cero.', status: 'En preparación' },
  { key: 'ai', title: 'AI', description: 'Capacidades inteligentes bajo supervisión y contexto.', status: 'En preparación' },
];

interface SessionState {
  token: string;
  identity: { identityId: string; email: string; name: string; profileType: string; role: string };
  workspace?: { workspaceId: string; consumerId: string; vertical: string; capabilities: string[]; licenseId: string; licenseActive: boolean };
}

function getSession(): SessionState | null {
  try {
    const raw = localStorage.getItem('pcs_session');
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function saveSession(s: SessionState): void {
  localStorage.setItem('pcs_session', JSON.stringify(s));
}

function clearSession(): void {
  localStorage.removeItem('pcs_session');
}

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

function LoginPage({ onLogin }: { onLogin: (s: SessionState) => void }): ReactElement {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent): Promise<void> => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const loginRes = await fetch(`${RUNTIME_URL}/identity/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const loginData = await loginRes.json();
      if (!loginRes.ok) {
        setError(loginData.error === 'invalid_credentials' ? 'Correo o contraseña incorrectos' : (loginData.error ?? 'Error de conexión'));
        return;
      }

      const wsRes = await fetch(`${RUNTIME_URL}/workspace/resolve`, {
        headers: { 'Authorization': `Bearer ${loginData.token}` },
      });
      const wsData = wsRes.ok ? await wsRes.json() : null;

      const session: SessionState = {
        token: loginData.token,
        identity: loginData.identity,
        workspace: wsData?.workspace ?? undefined,
      };
      saveSession(session);
      onLogin(session);
    } catch {
      setError('No se pudo conectar al Runtime. Verifica que esté corriendo en localhost:10000.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="page-content narrow-content">
      <p className="eyebrow">Login Universal</p>
      <h2>Iniciar sesión</h2>
      <p className="page-intro">
        Accede al ecosistema Punto Cero System con tus credenciales.
      </p>
      <form onSubmit={handleSubmit} style={{ maxWidth: 420 }}>
        <div style={{ marginBottom: 16 }}>
          <label style={{ display: 'block', marginBottom: 6, color: 'var(--muted)', fontSize: 12, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
            Correo electrónico
          </label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoFocus
            style={{ width: '100%', padding: '12px 14px', border: '1px solid var(--line)', borderRadius: 8, background: 'var(--panel)', color: '#f5f4f9', fontSize: 15 }}
            placeholder="usuario@puntocerosystem.com"
          />
        </div>
        <div style={{ marginBottom: 24 }}>
          <label style={{ display: 'block', marginBottom: 6, color: 'var(--muted)', fontSize: 12, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
            Contraseña
          </label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            style={{ width: '100%', padding: '12px 14px', border: '1px solid var(--line)', borderRadius: 8, background: 'var(--panel)', color: '#f5f4f9', fontSize: 15 }}
          />
        </div>
        {error && (
          <p style={{ marginBottom: 16, padding: '10px 14px', borderRadius: 8, background: 'rgba(255,80,80,0.12)', color: '#ff8a8a', fontSize: 13 }}>
            {error}
          </p>
        )}
        <button type="submit" className="button button-primary" disabled={loading} style={{ width: '100%', cursor: loading ? 'wait' : 'pointer' }}>
          {loading ? 'Conectando...' : 'Entrar'}
        </button>
      </form>
      <div className="notice" style={{ marginTop: 32 }}>
        <strong style={{ display: 'block', marginBottom: 8, fontSize: 12 }}>Credenciales de demo</strong>
        <table style={{ width: '100%', fontSize: 12, color: 'var(--muted)', borderCollapse: 'collapse' }}>
          <thead><tr style={{ borderBottom: '1px solid var(--line)' }}>
            <th style={{ textAlign: 'left', padding: '4px 8px' }}>Vertical</th>
            <th style={{ textAlign: 'left', padding: '4px 8px' }}>Email</th>
            <th style={{ textAlign: 'left', padding: '4px 8px' }}>Password</th>
          </tr></thead>
          <tbody>
            <tr><td style={{ padding: '4px 8px' }}>Legal</td><td style={{ padding: '4px 8px' }}>abogado.demo@puntocerosystem.com</td><td style={{ padding: '4px 8px' }}>LegalDemo123!</td></tr>
            <tr><td style={{ padding: '4px 8px' }}>Medical</td><td style={{ padding: '4px 8px' }}>doctor.demo@puntocerosystem.com</td><td style={{ padding: '4px 8px' }}>MedicalDemo123!</td></tr>
            <tr><td style={{ padding: '4px 8px' }}>Business</td><td style={{ padding: '4px 8px' }}>empresa.demo@puntocerosystem.com</td><td style={{ padding: '4px 8px' }}>BusinessDemo123!</td></tr>
          </tbody>
        </table>
      </div>
    </main>
  );
}

function DashboardPage({ session, onLogout }: { session: SessionState; onLogout: () => void }): ReactElement {
  const { identity, workspace } = session;
  const verticalLabel = workspace?.vertical
    ? workspace.vertical.charAt(0).toUpperCase() + workspace.vertical.slice(1)
    : 'Sin vertical';

  return (
    <main className="page-content">
      <p className="eyebrow">Workspace activo</p>
      <h2>Punto Cero {verticalLabel}</h2>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: 14, marginTop: 28 }}>
        <div className="ecosystem-card">
          <div className="card-status">Identidad</div>
          <h3>{identity.name}</h3>
          <p className="ecosystem-card-description">{identity.email}</p>
          <p className="ecosystem-card-description" style={{ marginTop: 6 }}>
            Rol: <strong style={{ color: '#c1b2ff' }}>{identity.role}</strong> &middot; Perfil: {identity.profileType}
          </p>
        </div>

        {workspace && (
          <div className="ecosystem-card">
            <div className="card-status">Workspace</div>
            <h3>{workspace.workspaceId}</h3>
            <p className="ecosystem-card-description">
              Consumer: <strong style={{ color: '#c1b2ff' }}>{workspace.consumerId}</strong>
            </p>
            <p className="ecosystem-card-description" style={{ marginTop: 6 }}>
              Licencia: {workspace.licenseId} ({workspace.licenseActive ? 'Activa' : 'Inactiva'})
            </p>
          </div>
        )}

        {workspace && (
          <div className="ecosystem-card">
            <div className="card-status">Capabilities</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
              {workspace.capabilities.map((cap) => (
                <span key={cap} style={{ padding: '4px 10px', borderRadius: 100, border: '1px solid var(--line)', fontSize: 11, color: '#c1b2ff' }}>
                  {cap}
                </span>
              ))}
            </div>
          </div>
        )}
      </div>

      <div style={{ marginTop: 32, display: 'flex', gap: 12 }}>
        <button className="button button-secondary" onClick={onLogout}>Cerrar sesión</button>
      </div>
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

export function PortalApp(): ReactElement {
  const [path, setPath] = useState(window.location.pathname);
  const [session, setSession] = useState<SessionState | null>(getSession);

  useEffect(() => {
    const handlePopState = (): void => setPath(window.location.pathname);
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const navigate = (to: string): void => {
    window.history.pushState(null, '', to);
    setPath(to);
    window.scrollTo(0, 0);
  };

  const handleLogin = (s: SessionState): void => {
    setSession(s);
    navigate('/dashboard');
  };

  const handleLogout = (): void => {
    if (session?.token) {
      fetch(`${RUNTIME_URL}/identity/logout`, {
        method: 'POST',
        headers: { 'Authorization': `Bearer ${session.token}` },
      }).catch(() => {});
    }
    clearSession();
    setSession(null);
    navigate('/login');
  };

  const handleNavigation = (event: MouseEvent<HTMLDivElement>): void => {
    const target = event.target;
    if (!(target instanceof Element)) return;

    const link = target.closest('a');
    if (!link || link.target || link.origin !== window.location.origin) return;

    const nextPath = link.pathname;
    if (nextPath === window.location.pathname) return;

    event.preventDefault();
    navigate(link.pathname);
  };

  const getPage = (): ReactElement => {
    const p = path.replace(/\/+$/, '') || '/';

    if (p === '/dashboard') {
      if (!session) { navigate('/login'); return <LoginPage onLogin={handleLogin} />; }
      return <DashboardPage session={session} onLogout={handleLogout} />;
    }

    switch (p) {
      case '/': return <HomePage />;
      case '/login': return session ? <DashboardPage session={session} onLogout={handleLogout} /> : <LoginPage onLogin={handleLogin} />;
      case '/register': return <LoginPage onLogin={handleLogin} />;
      case '/ecosystem': return <EcosystemPage />;
      case '/business': return <BusinessPage />;
      case '/contact': return <ContactPage />;
      default: return <NotFoundPage />;
    }
  };

  return (
    <div className="site-shell" onClick={handleNavigation}>
      <PageLayout>{getPage()}</PageLayout>
    </div>
  );
}
