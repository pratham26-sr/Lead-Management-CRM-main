import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { reportsService } from '../../../services/reports.service';
import { PageHeader } from '../../ui/PageHeader';
import { StatCard } from '../../ui/StatCard';
import { Card, CardHeader, CardTitle } from '../../ui/Card';
import { Button } from '../../ui/Button';
import { EmptyState } from '../../ui/EmptyState';

export function SalesDashboard() {
  const [metrics, setMetrics] = useState({
    myLeadsCount: 0,
    followUpsDueToday: 0,
    upcomingFollowUps: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const kpisRes = await reportsService.getDashboardKPIs();

        setMetrics({
          myLeadsCount: kpisRes.data.totalLeads,
          followUpsDueToday: kpisRes.data.followUpsDueToday ?? 0,
          upcomingFollowUps: kpisRes.data.upcomingFollowUps ?? 0,
        });
      } catch (err) {
        console.error('Failed to fetch sales dashboard data', err);
        setError('Failed to load dashboard data.');
        toast.error('Failed to load dashboard');
      } finally {
        setIsLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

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
        title="My Workspace"
        description="Personal productivity and lead management."
        actions={
          <Button variant="primary" icon={<i className="bi bi-people me-2"></i>} onClick={() => navigate('/leads')}>
            View My Leads
          </Button>
        }
      />

      {/* Error alert */}
      {error && (
        <div className="alert alert-warning" role="alert">
          Failed to load KPIs. Please refresh.
        </div>
      )}

      {/* Primary KPIs */}
      <div className="row g-3">
        <div className="col-12 col-sm-4"><StatCard title="My Assigned Leads" value={metrics.myLeadsCount} /></div>
        <div className="col-12 col-sm-4"><StatCard title="Follow-Ups Due Today" value={metrics.followUpsDueToday} /></div>
        <div className="col-12 col-sm-4"><StatCard title="Upcoming Follow-Ups" value={metrics.upcomingFollowUps} /></div>
      </div>

      <div className="row g-4 mt-1">
        {/* Pipeline Snapshot */}
        <div className="col-12 col-xl-6">
          <Card className="h-100">
            <CardHeader>
              <CardTitle>My Pipeline Snapshot</CardTitle>
            </CardHeader>
            <div className="mt-3 h-100">
               <EmptyState
                 title="Pipeline Visualization Coming Soon"
                 description="A visual breakdown of your leads by stage will appear here."
                 icon="bi-pie-chart"
               />
            </div>
          </Card>
        </div>

        {/* Recent Activity */}
        <div className="col-12 col-xl-6">
          <Card className="h-100">
            <CardHeader>
              <CardTitle>My Recent Activity</CardTitle>
            </CardHeader>
            <div className="mt-3 h-100">
               <EmptyState
                 title="Activity Feed Coming Soon"
                 description="Your recent calls, emails, and notes will be tracked here."
                 icon="bi-journal-text"
               />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
