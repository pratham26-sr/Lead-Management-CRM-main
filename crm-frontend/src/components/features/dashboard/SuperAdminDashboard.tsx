import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import api from '../../../services/axios';
import { reportsService } from '../../../services/reports.service';
import { PageHeader } from '../../ui/PageHeader';
import { StatCard } from '../../ui/StatCard';
import { Card, CardHeader, CardTitle } from '../../ui/Card';
import { DataTable, type ColumnDef } from '../../ui/DataTable';
import { Badge } from '../../ui/Badge';
import { EmptyState } from '../../ui/EmptyState';

export function SuperAdminDashboard() {
  const [metrics, setMetrics] = useState({
    totalLeads: 0,
    totalUsers: 0,
    activeUsers: 0,
    activeCampaigns: 0,
    leadSourcesCount: 0,
  });
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Date range filter state
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  // Applied filter (only updates on "Apply" click)
  const [appliedFilters, setAppliedFilters] = useState<{ startDate?: string; endDate?: string }>({});

  const fetchDashboardData = async (filters: { startDate?: string; endDate?: string } = {}) => {
    setIsLoading(true);
    setError(null);
    try {
      const [kpisRes, auditLogsRes] = await Promise.all([
        reportsService.getDashboardKPIs(filters),
        api.get('/audit-logs', { params: { limit: 5 } }),
      ]);

      setMetrics({
        totalLeads: kpisRes.data.totalLeads,
        totalUsers: kpisRes.data.totalUsers ?? 0,
        activeUsers: kpisRes.data.activeUsers ?? 0,
        // Backend stores the total campaign count under the key `activeCampaigns`
        activeCampaigns: kpisRes.data.activeCampaigns ?? 0,
        leadSourcesCount: kpisRes.data.leadSourcesCount ?? 0,
      });

      setAuditLogs(auditLogsRes.data.data);
    } catch (err) {
      console.error('Failed to fetch dashboard data', err);
      setError('Failed to load dashboard data.');
      toast.error('Failed to load dashboard');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData(appliedFilters);
  }, [appliedFilters]);

  const handleApplyFilter = () => {
    setAppliedFilters({ startDate: startDate || undefined, endDate: endDate || undefined });
  };

  const auditColumns: ColumnDef<any>[] = [
    { header: 'Action', accessorKey: 'action', className: 'fw-medium text-dark' },
    { header: 'Resource', accessorKey: 'resource' },
    {
      header: 'Timestamp',
      cell: (item) => new Date(item.createdAt).toLocaleString()
    },
    {
      header: 'User ID',
      accessorKey: 'userId',
      className: 'text-muted small'
    },
  ];

  if (isLoading) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: '50vh' }}>
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading dashboard...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="d-flex flex-column gap-4 pb-5">
      <PageHeader
        title="Super Admin Dashboard"
        description="System-wide CRM visibility and metrics."
      />

      {/* Date Range Filter */}
      <div className="d-flex align-items-center gap-3 flex-wrap">
        <div className="d-flex align-items-center gap-2">
          <label htmlFor="super-admin-start-date" className="form-label mb-0 text-muted small">From</label>
          <input
            id="super-admin-start-date"
            type="date"
            className="form-control form-control-sm"
            style={{ width: 'auto' }}
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>
        <div className="d-flex align-items-center gap-2">
          <label htmlFor="super-admin-end-date" className="form-label mb-0 text-muted small">To</label>
          <input
            id="super-admin-end-date"
            type="date"
            className="form-control form-control-sm"
            style={{ width: 'auto' }}
            value={endDate}
            onChange={(e) => setEndDate(e.target.value)}
          />
        </div>
        <button className="btn btn-primary btn-sm" onClick={handleApplyFilter}>
          Apply
        </button>
      </div>

      {/* Error alert */}
      {error && (
        <div className="alert alert-warning" role="alert">
          Failed to load KPIs. Please refresh.
        </div>
      )}

      {/* System KPIs */}
      <div className="row g-3">
        <div className="col-12 col-sm-6 col-lg"><StatCard title="Total Leads" value={metrics.totalLeads} /></div>
        <div className="col-12 col-sm-6 col-lg"><StatCard title="Total Users" value={metrics.totalUsers} /></div>
        <div className="col-12 col-sm-6 col-lg"><StatCard title="Campaigns" value={metrics.activeCampaigns} /></div>
        <div className="col-12 col-sm-6 col-lg"><StatCard title="Lead Sources" value={metrics.leadSourcesCount} /></div>
      </div>

      <div className="row g-4 mt-1">
        {/* User Performance Summary (Placeholder) */}
        <div className="col-12 col-xl-6">
          <Card className="h-100">
            <CardHeader>
              <CardTitle>User Performance Summary</CardTitle>
            </CardHeader>
            <div className="mt-3 h-100">
               <EmptyState
                 title="Performance Analytics Coming Soon"
                 description="Detailed user assignment and conversion metrics are currently in development."
                 icon="bi-graph-up"
               />
            </div>
          </Card>
        </div>

        {/* System Overview */}
        <div className="col-12 col-xl-6">
          <Card className="h-100">
            <CardHeader>
              <CardTitle>System Overview</CardTitle>
            </CardHeader>
            <div className="mt-3 p-4 bg-light rounded d-flex flex-column gap-3 h-100 justify-content-center">
              <div className="d-flex justify-content-between align-items-center">
                <span className="text-muted-dark fw-medium">Active System Users</span>
                <Badge variant="success">{metrics.activeUsers} Active</Badge>
              </div>
            </div>
          </Card>
        </div>
      </div>

      {/* Recent Audit Activity */}
      <div className="row mt-1">
        <div className="col-12">
          <Card noPadding>
            <CardHeader>
              <CardTitle>Recent Audit Activity</CardTitle>
            </CardHeader>
            <div className="mt-3">
              <DataTable
                columns={auditColumns}
                data={auditLogs}
                keyExtractor={(item) => item.id}
                emptyStateTitle="No audit logs found"
                emptyStateDescription="No system activity has been recorded yet."
              />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
