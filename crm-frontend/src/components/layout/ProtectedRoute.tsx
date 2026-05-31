import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import type { User } from '../../services/auth.service';
import { EmptyState } from '../ui/EmptyState';

interface ProtectedRouteProps {
  allowedRoles?: User['role'][];
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ allowedRoles }) => {
  const { user, isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="d-flex justify-content-center align-items-center vh-100">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && user && !allowedRoles.includes(user.role)) {
    return (
      <EmptyState 
        title="403 Forbidden" 
        description="You do not have the required permissions to view this page." 
        icon="bi-shield-lock" 
        className="mt-5" 
      />
    );
  }

  return <Outlet />;
};
