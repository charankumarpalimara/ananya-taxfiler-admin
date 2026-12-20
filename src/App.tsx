import { Routes, Route, Navigate } from 'react-router-dom';
import DashboardPage from './pages/DashboardPage';
import LoginPage from './pages/LoginPage';
import ClientsPage from './pages/ClientsPage';
import ClientDetailsPage from './pages/ClientDetailsPage';
import SubmissionsPage from './pages/SubmissionsPage';
import RegistrationsPage from './pages/RegistrationsPage';
import DocumentsPage from './pages/DocumentsPage';
import CalendarPage from './pages/CalendarPage';
import ServicesPage from './pages/ServicesPage';
import SettingsPage from './pages/SettingsPage';

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<DashboardPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/clients" element={<ClientsPage />} />
      <Route path="/clients/:id" element={<ClientDetailsPage />} />
      <Route path="/submissions" element={<SubmissionsPage />} />
      <Route path="/registrations" element={<RegistrationsPage />} />
      <Route path="/documents" element={<DocumentsPage />} />
      <Route path="/calendar" element={<CalendarPage />} />
      <Route path="/services" element={<ServicesPage />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
