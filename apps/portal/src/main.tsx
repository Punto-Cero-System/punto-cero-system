import { createRoot } from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { HomePage } from './pages/HomePage';
import { CorePage } from './pages/CorePage';
import { OnePage } from './pages/OnePage';
import { LegalPage } from './pages/LegalPage';
import { MedicalPage } from './pages/MedicalPage';
import { BusinessPage } from './pages/BusinessPage';
import { AIPage } from './pages/AIPage';
import { ContactPage } from './pages/ContactPage';

const container = document.getElementById('root');
if (container) {
  const root = createRoot(container);
  root.render(
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/core" element={<CorePage />} />
        <Route path="/one" element={<OnePage />} />
        <Route path="/legal" element={<LegalPage />} />
        <Route path="/medical" element={<MedicalPage />} />
        <Route path="/business" element={<BusinessPage />} />
        <Route path="/ai" element={<AIPage />} />
        <Route path="/contact" element={<ContactPage />} />
      </Routes>
    </BrowserRouter>
  );
}
