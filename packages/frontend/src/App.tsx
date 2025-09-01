import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuthStore } from './stores/auth';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { DashboardPage } from './pages/DashboardPage';
import { WorkflowEditorPage } from './pages/WorkflowEditorPage';
import { WorkflowsPage } from './pages/WorkflowsPage';
import { ExecutionsPage } from './pages/ExecutionsPage';
import { SettingsPage } from './pages/SettingsPage';
import { Integration } from './pages/Integration';
import { TemplateMarketplace } from './pages/TemplateMarketplace';
import { MonitoringDashboard } from './pages/MonitoringDashboard';
import { Layout } from './components/Layout';
import { ErrorBoundary } from './components/ErrorBoundary';

function App() {
  const { isAuthenticated, isLoading } = useAuthStore();

  return (
    <ErrorBoundary>
      {isLoading && (
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-primary"></div>
        </div>
      )}

      {!isAuthenticated && !isLoading && (
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      )}

      {isAuthenticated && !isLoading && (
        <Layout>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/workflows" element={<WorkflowsPage />} />
            <Route path="/workflow/:id" element={<WorkflowEditorPage />} />
            <Route path="/workflow/new" element={<WorkflowEditorPage />} />
            <Route path="/executions" element={<ExecutionsPage />} />
            <Route path="/integrations" element={<Integration />} />
            <Route path="/templates" element={<TemplateMarketplace />} />
            <Route path="/monitoring" element={<MonitoringDashboard />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      )}
    </ErrorBoundary>
  );
}

export default App;