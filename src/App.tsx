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
import TaxPreparationPage from './pages/TaxPreparationPage';
import FilingPage from './pages/FilingPage';
import ReferralsPage from './pages/ReferralsPage';
import StaffManagementPage from './pages/StaffManagementPage';
import RolesPermissionsPage from './pages/RolesPermissionsPage';
import CallSheetsPage from './pages/CallSheetsPage';
import GiveDataPage from './pages/GiveDataPage';
import EmployeeAssignmentsPage from './pages/EmployeeAssignmentsPage';
import MyCallsPage from './pages/MyCallsPage';
import CallLogsPage from './pages/CallLogsPage';
import CallStatusesPage from './pages/CallStatusesPage';
import { AdminProtectedRoute, AdminPermissionRoute } from './components/ProtectedRoute';
import { PERMISSIONS } from './utils/permissions';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route
        path="/"
        element={
          <AdminProtectedRoute>
            <AdminPermissionRoute permission={PERMISSIONS.VIEW_DASHBOARD}>
              <DashboardPage />
            </AdminPermissionRoute>
          </AdminProtectedRoute>
        }
      />
      <Route
        path="/clients"
        element={
          <AdminProtectedRoute>
            <AdminPermissionRoute permission={PERMISSIONS.VIEW_CLIENTS}>
              <ClientsPage />
            </AdminPermissionRoute>
          </AdminProtectedRoute>
        }
      />
      <Route
        path="/clients/:id"
        element={
          <AdminProtectedRoute>
            <AdminPermissionRoute permission={PERMISSIONS.VIEW_CLIENTS}>
              <ClientDetailsPage />
            </AdminPermissionRoute>
          </AdminProtectedRoute>
        }
      />
      <Route
        path="/submissions"
        element={
          <AdminProtectedRoute>
            <AdminPermissionRoute permission={PERMISSIONS.VIEW_SUBMISSIONS}>
              <SubmissionsPage />
            </AdminPermissionRoute>
          </AdminProtectedRoute>
        }
      />
      <Route
        path="/registrations"
        element={
          <AdminProtectedRoute>
            <AdminPermissionRoute permission={PERMISSIONS.VIEW_REGISTRATIONS}>
              <RegistrationsPage />
            </AdminPermissionRoute>
          </AdminProtectedRoute>
        }
      />
      <Route
        path="/documents"
        element={
          <AdminProtectedRoute>
            <AdminPermissionRoute permission={PERMISSIONS.VIEW_DOCUMENTS}>
              <DocumentsPage />
            </AdminPermissionRoute>
          </AdminProtectedRoute>
        }
      />
      <Route
        path="/calendar"
        element={
          <AdminProtectedRoute>
            <AdminPermissionRoute permission={PERMISSIONS.VIEW_CALENDAR}>
              <CalendarPage />
            </AdminPermissionRoute>
          </AdminProtectedRoute>
        }
      />
      <Route
        path="/tax-preparation"
        element={
          <AdminProtectedRoute>
            <AdminPermissionRoute permission={PERMISSIONS.VIEW_TAX_PREP}>
              <TaxPreparationPage />
            </AdminPermissionRoute>
          </AdminProtectedRoute>
        }
      />
      <Route
        path="/filing"
        element={
          <AdminProtectedRoute>
            <AdminPermissionRoute permission={PERMISSIONS.VIEW_FILING}>
              <FilingPage />
            </AdminPermissionRoute>
          </AdminProtectedRoute>
        }
      />
      <Route
        path="/referrals"
        element={
          <AdminProtectedRoute>
            <AdminPermissionRoute permission={PERMISSIONS.VIEW_REFERRALS}>
              <ReferralsPage />
            </AdminPermissionRoute>
          </AdminProtectedRoute>
        }
      />
      <Route
        path="/services"
        element={
          <AdminProtectedRoute>
            <AdminPermissionRoute permission={PERMISSIONS.VIEW_SERVICES}>
              <ServicesPage />
            </AdminPermissionRoute>
          </AdminProtectedRoute>
        }
      />
      <Route
        path="/settings"
        element={
          <AdminProtectedRoute>
            <AdminPermissionRoute permission={PERMISSIONS.VIEW_SETTINGS}>
              <SettingsPage />
            </AdminPermissionRoute>
          </AdminProtectedRoute>
        }
      />
      <Route
        path="/settings/team"
        element={
          <AdminProtectedRoute>
            <AdminPermissionRoute permission={PERMISSIONS.VIEW_STAFF_MANAGEMENT}>
              <StaffManagementPage />
            </AdminPermissionRoute>
          </AdminProtectedRoute>
        }
      />
      <Route
        path="/settings/roles"
        element={
          <AdminProtectedRoute>
            <AdminPermissionRoute permission={PERMISSIONS.VIEW_ROLES_PERMISSIONS}>
              <RolesPermissionsPage />
            </AdminPermissionRoute>
          </AdminProtectedRoute>
        }
      />
      <Route
        path="/call-assign/sheets"
        element={
          <AdminProtectedRoute>
            <AdminPermissionRoute permission={PERMISSIONS.VIEW_TELECRM_ASSIGN}>
              <CallSheetsPage />
            </AdminPermissionRoute>
          </AdminProtectedRoute>
        }
      />
      <Route
        path="/call-assign/give-data"
        element={
          <AdminProtectedRoute>
            <AdminPermissionRoute permission={PERMISSIONS.VIEW_TELECRM_ASSIGN}>
              <GiveDataPage />
            </AdminPermissionRoute>
          </AdminProtectedRoute>
        }
      />
      <Route
        path="/call-assign/assignments"
        element={
          <AdminProtectedRoute>
            <AdminPermissionRoute permission={PERMISSIONS.VIEW_TELECRM_ASSIGN}>
              <EmployeeAssignmentsPage />
            </AdminPermissionRoute>
          </AdminProtectedRoute>
        }
      />
      <Route
        path="/call-assign/my-calls"
        element={
          <AdminProtectedRoute>
            <AdminPermissionRoute permission={PERMISSIONS.VIEW_TELECRM_MY_CALLS}>
              <MyCallsPage />
            </AdminPermissionRoute>
          </AdminProtectedRoute>
        }
      />
      <Route
        path="/call-assign/logs"
        element={
          <AdminProtectedRoute>
            <AdminPermissionRoute permission={PERMISSIONS.VIEW_TELECRM_ASSIGN}>
              <CallLogsPage />
            </AdminPermissionRoute>
          </AdminProtectedRoute>
        }
      />
      <Route
        path="/call-assign/statuses"
        element={
          <AdminProtectedRoute>
            <AdminPermissionRoute permission={PERMISSIONS.VIEW_TELECRM_ASSIGN}>
              <CallStatusesPage />
            </AdminPermissionRoute>
          </AdminProtectedRoute>
        }
      />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
