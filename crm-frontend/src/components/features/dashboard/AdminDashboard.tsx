import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { reportsService } from '../../../services/reports.service';
import { PageHeader } from '../../ui/PageHeader';
import { StatCard } from '../../ui/StatCard';
import { Card, CardHeader, CardTitle } from '../../ui/Card';
import { EmptyState } from '../../ui/EmptyState';

export function AdminDashboard() {
  const [metrics, setMetrics] = useState({
    totalLeads: 0,
    activeCampaigns: 0,
    followUpsDue: 0,
  });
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
      const kpisRes = await reportsService.getDashboardKPIs(filters);

      setMetrics({
        totalLeads: kpisRes.data.totalLeads,
        activeCampaigns: kpisRes.data.activeCampaigns ?? 0,
        followUpsDue: kpisRes.data.followUpsDueToday ?? 0,
      });
    } catch (err) {
      console.error('Failed to fetch admin dashboard data', err);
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
        title="Admin Dashboard"
        description="Operational management and team oversight."
      />

      {/* Date Range Filter */}
      <div className="d-flex align-items-center gap-3 flex-wrap">
        <div className="d-flex align-items-center gap-2">
          <label htmlFor="admin-start-date" className="form-label mb-0 text-muted small">From</label>
          <input
            id="admin-start-date"
            type="date"
            className="form-control form-control-sm"
            style={{ width: 'auto' }}
            value={startDate}
            onChange={(e) => setStartDate(e.target.value)}
          />
        </div>
        <div className="d-flex align-items-center gap-2">
          <label htmlFor="admin-end-date" className="form-label mb-0 text-muted small">To</label>
          <input
            id="admin-end-date"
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
          {error} Please refresh.
        </div>
      )}

      {/* Lead & Campaign KPIs */}
      <div className="row g-3">
        <div className="col-12 col-sm-6 col-lg"><StatCard title="Total Leads" value={metrics.totalLeads} /></div>
        <div className="col-12 col-sm-6 col-lg"><StatCard title="Active Campaigns" value={metrics.activeCampaigns} /></div>
        <div className="col-12 col-sm-6 col-lg"><StatCard title="Qualified Leads" comingSoon /></div>
        <div className="col-12 col-sm-6 col-lg"><StatCard title="Follow-Ups Due Today" value={metrics.followUpsDue} /></div>
      </div>

      <div className="row g-4 mt-1">
        {/* Team Performance Summary */}
        <div className="col-12 col-xl-6">
          <Card className="h-100">
            <CardHeader>
              <CardTitle>Team Performance Summary</CardTitle>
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

        {/* Recent Lead Activity — endpoint pending */}
        <div className="col-12 col-xl-6">
          <Card className="h-100">
            <CardHeader className="px-0 pt-0">
              <CardTitle>Recent Lead Activity</CardTitle>
            </CardHeader>
            <div className="mt-4">
              {/* Recent activity — endpoint pending */}
              <EmptyState
                title="Activity Feed Coming Soon"
                description="Recent lead activity will be displayed here once the activity endpoint is available."
                icon="bi-clock-history"
              />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
