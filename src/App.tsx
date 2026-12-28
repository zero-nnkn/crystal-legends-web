import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { I18nProvider } from './lib/i18n';
import { Layout } from './components/Layout';
import { HomePage } from './pages/HomePage';
import { HeroesPage } from './pages/HeroesPage';
import { HeroDetailPage } from './pages/HeroDetailPage';
import { EquipmentPage, StaffsPage } from './pages/EquipmentPage';
import { SchedulePage } from './pages/SchedulePage';
import { LabPage } from './pages/LabPage';
import { TierListPage } from './pages/TierListPage';
import { NotFoundPage } from './pages/NotFoundPage';

export default function App() {
  return (
    <I18nProvider>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<HomePage />} />
            <Route path="heroes" element={<HeroesPage />} />
            <Route path="heroes/:slug" element={<HeroDetailPage />} />
            <Route path="equipment" element={<EquipmentPage />} />
            <Route path="staffs" element={<StaffsPage />} />
            <Route path="schedule" element={<SchedulePage />} />
            <Route path="tier-list" element={<TierListPage />} />
            <Route path="lab" element={<LabPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Routes>
      </BrowserRouter>
    </I18nProvider>
  );
}
