import { createRoot } from 'react-dom/client';
import { PortalApp } from './PortalApp';
import '../styles.css';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Portal root element was not found');
}

createRoot(rootElement).render(<PortalApp />);