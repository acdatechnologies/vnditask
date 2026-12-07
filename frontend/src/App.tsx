import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import { ProtectedRoute } from './components/auth/ProtectedRoute';
import AppLayout from './components/layout/AppLayout';
import LoginPage from './pages/LoginPage';
import ForgotPasswordPage from './pages/ForgotPasswordPage';
import DashboardPage from './pages/DashboardPage';
import MyTasksPage from './pages/MyTasksPage';
import ProjectsPage from './pages/ProjectsPage';
import EmployeesPage from './pages/EmployeesPage';
import TimeTrackingPage from './pages/TimeTrackingPage';
import ReportsPage from './pages/ReportsPage';
import NotificationsPage from './pages/NotificationsPage';
import AdministrationPage from './pages/AdministrationPage';
import SettingsPage from './pages/SettingsPage';
import { getDefaultRouteForRole } from './lib/rbac';

function ModulePlaceholder({ title, phase }: { title: string; phase: string }) {
  return (
    <div className="bg-[#151922] border border-white/10 rounded-2xl p-6">
      <h1 className="text-xl font-semibold text-[#F8FAFC]">{title}</h1>
      <p className="text-sm text-[#94A3B8] mt-1">
        Ready for implementation in {phase}.
      </p>
    </div>
  );
}

function RootRedirect() {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  return <Navigate to={getDefaultRouteForRole(user.role)} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <DataProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/" element={<RootRedirect />} />

            <Route element={<ProtectedRoute />}>
              <Route element={<AppLayout />}>
                <Route element={<ProtectedRoute requiredRoute="/dashboard" />}>
                  <Route path="/dashboard" element={<DashboardPage />} />
                </Route>
                <Route element={<ProtectedRoute requiredRoute="/my-tasks" />}>
                  <Route path="/my-tasks" element={<MyTasksPage />} />
                </Route>
                <Route element={<ProtectedRoute requiredRoute="/projects" />}>
                  <Route path="/projects" element={<ProjectsPage />} />
                </Route>
                <Route element={<ProtectedRoute requiredRoute="/employees" />}>
                  <Route path="/employees" element={<EmployeesPage />} />
                </Route>
                <Route element={<ProtectedRoute requiredRoute="/time-tracking" />}>
                  <Route path="/time-tracking" element={<TimeTrackingPage />} />
                </Route>
                <Route element={<ProtectedRoute requiredRoute="/reports" />}>
                  <Route path="/reports" element={<ReportsPage />} />
                </Route>
                <Route element={<ProtectedRoute requiredRoute="/notifications" />}>
                  <Route path="/notifications" element={<NotificationsPage />} />
                </Route>
                <Route element={<ProtectedRoute requiredRoute="/administration" />}>
                  <Route path="/administration" element={<AdministrationPage />} />
                </Route>
                <Route element={<ProtectedRoute requiredRoute="/settings" />}>
                  <Route path="/settings" element={<SettingsPage />} />
                </Route>
              </Route>
            </Route>

            <Route path="*" element={<RootRedirect />} />
          </Routes>
        </BrowserRouter>
      </DataProvider>
    </AuthProvider>
  );
}
