import { createRoot } from 'react-dom/client';
import { HomePage } from '../pages/HomePage';

export function renderPortal(rootId: string = 'root'): void {
  const container = document.getElementById(rootId);
  if (container) {
    const root = createRoot(container);
    root.render(<HomePage />);
  }
}
