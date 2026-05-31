import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppLayout } from './components/layout/AppLayout';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { AuthProvider } from './contexts/AuthContext';
import { Login } from './pages/auth/Login';
import { EmptyState } from './components/ui/EmptyState';
import { RoleDashboardResolver } from './components/features/dashboard/RoleDashboardResolver';
import { RbacDebugPage } from './pages/debug/RbacDebugPage';
import { FollowUps } from './pages/FollowUps';
import { LeadSources } from './pages/settings/LeadSources';
import { LeadStages } from './pages/settings/LeadStages';
import { Leads } from './pages/Leads';
import { LeadDetail } from './pages/LeadDetail';
import { LeadBulkUpload } from './pages/LeadBulkUpload';
import { Reports } from './pages/Reports';
import { Campaigns } from './pages/Campaigns';
import ComingSoon from './components/ui/ComingSoon';
import Users from './pages/Users';
import AuditLogs from './pages/AuditLogs';
function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          
          <Route element={<ProtectedRoute />}>
            <Route element={<AppLayout />}>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<RoleDashboardResolver />} />
              <Route path="/reports" element={<Reports />} />
              
              {/* Leads Module */}
              <Route path="/leads" element={<Leads />} />
              <Route path="/leads/upload" element={<LeadBulkUpload />} />
              <Route path="/leads/:id" element={<LeadDetail />} />
              <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']} />}>
                <Route path="/leads/sources" element={<LeadSources />} />
                <Route path="/leads/stages" element={<LeadStages />} />
              </Route>

              <Route path="/campaigns" element={<Campaigns />} />
              <Route path="/lead-sources" element={<Navigate to="/leads/sources" replace />} />
              
              <Route path="/users" element={<Users />} />
              <Route path="/audit-logs" element={<AuditLogs />} />

              <Route path="/tasks" element={<FollowUps />} />
              <Route path="/pipeline" element={<EmptyState title="Pipeline" description="Coming soon: Visual pipeline management." icon="bi-kanban" className="mt-5" />} />
              <Route path="/ai-scripts" element={<ComingSoon feature="AI Call Scripts" />} />
              <Route path="/qualification-questions" element={<ComingSoon feature="Qualification Questions" />} />
              <Route path="/settings" element={<Navigate to="/leads/sources" replace />} />
              <Route path="/settings/lead-sources" element={<Navigate to="/leads/sources" replace />} />
              <Route path="/settings/lead-stages" element={<Navigate to="/leads/stages" replace />} />
              
              <Route element={<ProtectedRoute allowedRoles={['SUPER_ADMIN']} />}>
                <Route path="/debug/rbac" element={<RbacDebugPage />} />
              </Route>

              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Route>
          </Route>
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}

export default App;
