import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { LandingPage } from './pages/LandingPage';
import { DashboardLayout } from './pages/DashboardLayout';
import { HotspotMap } from './pages/HotspotMap';
import { DriverAnalysis } from './pages/DriverAnalysis';
import { ModelValidation } from './pages/ModelValidation';
import { ScenarioSimulator } from './pages/ScenarioSimulator';
import { CitySummary } from './pages/CitySummary';

function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/dashboard/:city" element={<DashboardLayout />}>
            <Route index element={<HotspotMap />} />
            <Route path="drivers" element={<DriverAnalysis />} />
            <Route path="model" element={<ModelValidation />} />
            <Route path="simulate" element={<ScenarioSimulator />} />
            <Route path="summary" element={<CitySummary />} />
            <Route path="*" element={<Navigate to="" replace />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}

export default App;
