import React from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { SuperAdminDashboard } from './SuperAdminDashboard';
import { AdminDashboard } from './AdminDashboard';
import { SalesDashboard } from './SalesDashboard';
import { EmptyState } from '../../ui/EmptyState';

export const RoleDashboardResolver: React.FC = () => {
  const { user } = useAuth();

  if (!user) {
    return <EmptyState title="Not Authenticated" description="Please log in to view the dashboard." />;
  }

  switch (user.role) {
    case 'SUPER_ADMIN':
      return <SuperAdminDashboard />;
    case 'ADMIN':
      return <AdminDashboard />;
    case 'SALES_USER':
      return <SalesDashboard />;
    default:
      return <EmptyState title="Unknown Role" description="Your role is not recognized by the system." />;
  }
};
