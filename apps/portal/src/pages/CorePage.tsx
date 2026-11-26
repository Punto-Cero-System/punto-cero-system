/**
 * CorePage - Página de información del Core L1 a nivel público.
 * Datos readonly, información sobre la arquitectura frozen 0.1.0.
 *
 * Responsibility: Core L1 public information, S4 activable.
 * No modifica Core L1, solo muestra información pública readonly.
 * @version 0.1.0
 */
import type { ReactElement } from 'react';
import { Header } from '../components/Header';
import { Navigation } from '../components/Navigation';
import { Footer } from '../components/Footer';


export function CorePage(): ReactElement {
  return (
    <main className="page-core" aria-label="Página Core L1 pública">
      <Header />
      <Navigation />
      <section className="page-content" aria-section="core-content">
        <h2 className="page-title">Core L1 v0.1.0</h2>
        <p className="page-intro">
          Información de la capa foundation del sistema Punto Cero.
        </p>
        <ul className="core-features">
          <li>
            <strong>Version:</strong> 0.1.0
          </li>
          <li>
            <strong>Contratos:</strong> 11 contratos frozen
          </li>
          <li>
            <strong>Modificaciones:</strong> Ninguna (read-only)
          </li>
          <li>
            <strong>Arquitectura:</strong> Universal Adapter ready
          </li>
        </ul>
        <p className="core-disclaimer">
          Esta información es de carácter público y de solo lectura. 
          Para integraciones profundas, consultar la documentación S7-S11.
        </p>
      </section>
      <Footer />
    </main>
  );
}
