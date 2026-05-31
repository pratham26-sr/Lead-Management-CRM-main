import { useState, useEffect } from 'react';
import { PageHeader } from '../components/ui/PageHeader';
import { FilterBar } from '../components/ui/FilterBar';
import { StatCard } from '../components/ui/StatCard';
import { DataTable, type ColumnDef } from '../components/ui/DataTable';
import { ActivityTimeline } from '../components/ui/ActivityTimeline';
import { Card, CardHeader, CardTitle } from '../components/ui/Card';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { DashboardService, type FollowUpTask, type UserPerformance, type RecentActivity, type DashboardKPIs } from '../services/dashboard.service';
import { LeadModal } from '../components/leads/LeadModal';

type Role = 'SUPER_ADMIN' | 'ADMIN' | 'SALES_USER';

export function Dashboard() {
  const [role] = useState<Role>('SUPER_ADMIN'); // Mock RBAC state
  const [isLeadModalOpen, setIsLeadModalOpen] = useState(false);
  const [kpis, setKpis] = useState<DashboardKPIs | null>(null);
  const [followUps, setFollowUps] = useState<FollowUpTask[]>([]);
  const [userPerformance, setUserPerformance] = useState<UserPerformance[]>([]);
  const [activities, setActivities] = useState<RecentActivity[]>([]);

  useEffect(() => {
    // Mock fetching data
    DashboardService.getKPIs().then(setKpis);
    DashboardService.getFollowUpsDue().then(setFollowUps);
    DashboardService.getUserPerformance().then(setUserPerformance);
    DashboardService.getRecentActivity().then(setActivities);
  }, []);

  // Columns for Follow-Ups Due
  const followUpColumns: ColumnDef<FollowUpTask>[] = [
    { header: 'Lead Name', accessorKey: 'leadName', className: 'fw-medium text-dark' },
    { header: 'Assigned User', accessorKey: 'assignedUser', className: 'text-muted-dark' },
    { header: 'Date', accessorKey: 'followUpDate' },
    { header: 'Time', accessorKey: 'followUpTime' },
    { header: 'Status', cell: (item) => <Badge variant="neutral">{item.currentStatus}</Badge> },
  ];

  // Columns for User Performance
  const userPerformanceColumns: ColumnDef<UserPerformance>[] = [
    { header: 'User Name', accessorKey: 'userName', className: 'fw-medium text-dark' },
    { header: 'Assigned Leads', accessorKey: 'assignedLeads' },
    { header: 'Qualified Leads', accessorKey: 'qualifiedLeads' },
    { header: 'Converted Leads', accessorKey: 'convertedLeads' },
    { header: 'Conversion Rate', cell: (item) => <span className="fw-semibold text-success">{item.conversionRate}%</span> },
  ];

  const showTeamMetrics = role === 'SUPER_ADMIN' || role === 'ADMIN';

  return (
    <div className="d-flex flex-column gap-4 pb-5">
      {/* SECTION A: PAGE HEADER */}
      <PageHeader
        title="Dashboard"
        description="CRM Overview and Lead Management Summary"
        actions={
          <>
            <Button variant="outline" icon={<i className="bi bi-arrow-clockwise me-2"></i>}>Refresh</Button>
            <Button variant="outline" icon={<i className="bi bi-download me-2"></i>}>Export</Button>
            <Button variant="primary" onClick={() => setIsLeadModalOpen(true)} icon={<i className="bi bi-plus-lg me-2"></i>}>New Lead</Button>
          </>
        }
      />

      {/* SECTION B: GLOBAL FILTER BAR */}
      <FilterBar />

      {/* SECTION C: PRIMARY KPI ROW */}
      <div className="row g-3">
        <div className="col-12 col-sm-6 col-lg"><StatCard title="Total Leads" value={kpis?.totalLeads || 0} /></div>
        <div className="col-12 col-sm-6 col-lg"><StatCard title="Qualified Leads" value={kpis?.qualifiedLeads || 0} /></div>
        <div className="col-12 col-sm-6 col-lg"><StatCard title="Converted Leads" value={kpis?.convertedLeads || 0} /></div>
        <div className="col-12 col-sm-6 col-lg"><StatCard title="Follow-Ups Due Today" value={kpis?.followUpsDueToday || 0} /></div>
        <div className="col-12 col-sm-6 col-lg"><StatCard title="AI Call Success Rate" comingSoon /></div>
      </div>

      {/* SECTION D: SECONDARY KPI ROW */}
      <div className="row g-3">
        <div className="col-12 col-sm-4 col-md-3"><StatCard compact title="New Leads" value={kpis?.newLeads || 0} /></div>
        <div className="col-12 col-sm-4 col-md-3"><StatCard compact title="Leads Uploaded Today" value={kpis?.leadsUploadedToday || 0} /></div>
        <div className="col-12 col-sm-4 col-md-3"><StatCard compact title="Pending AI Calling" value={kpis?.leadsPendingAICall || 0} /></div>
        <div className="col-12 col-sm-4 col-md-3"><StatCard compact title="Called by AI" value={kpis?.leadsCalledByAI || 0} /></div>
        <div className="col-12 col-sm-4 col-md-3"><StatCard compact title="Disqualified Leads" value={kpis?.disqualifiedLeads || 0} /></div>
        <div className="col-12 col-sm-4 col-md-3"><StatCard compact title="Transferred to Sales" value={kpis?.leadsTransferredToSales || 0} /></div>
        <div className="col-12 col-sm-4 col-md-3"><StatCard compact title="Leads Lost" value={kpis?.leadsLost || 0} /></div>
        <div className="col-12 col-sm-4 col-md-3"><StatCard compact title="AI Call Failure Rate" comingSoon /></div>
      </div>

      <div className="row g-4 mt-1">
        {/* SECTION E: LEAD STATUS OVERVIEW */}
        <div className="col-12 col-xl-8">
          <Card className="h-100">
            <CardHeader className="border-bottom pb-3">
              <CardTitle>Lead Status Overview</CardTitle>
            </CardHeader>
            <div className="p-5 d-flex flex-column align-items-center justify-content-center h-100 text-center bg-light rounded-bottom opacity-75">
               <span className="badge bg-secondary bg-opacity-10 text-secondary border border-secondary border-opacity-25 rounded-pill px-3 py-2 mb-3">COMING SOON</span>
               <p className="text-muted-dark fw-medium mb-1">Visual Pipeline Not Yet Connected</p>
               <p className="text-muted small">Will display breakdown of New Lead, AI Calling Pending, AI Call In Progress, AI Called, Qualified, Assigned to Sales, Follow-Up Scheduled, Proposal Shared, Negotiation, Converted, Lost, and Future Follow-Up.</p>
            </div>
          </Card>
        </div>

        {/* SECTION F: AI CALLING SUMMARY */}
        {role === 'SUPER_ADMIN' && (
          <div className="col-12 col-xl-4">
            <Card className="h-100">
              <CardHeader className="border-bottom pb-3">
                <CardTitle>AI Calling Summary</CardTitle>
              </CardHeader>
              <div className="p-5 d-flex flex-column align-items-center justify-content-center h-100 text-center bg-light rounded-bottom opacity-75">
                 <span className="badge bg-secondary bg-opacity-10 text-secondary border border-secondary border-opacity-25 rounded-pill px-3 py-2 mb-3">COMING SOON</span>
                 <p className="text-muted-dark fw-medium mb-1">AI Service Disconnected</p>
                 <p className="text-muted small">Will track Attempts, Answered, Not Answered, Invalid Numbers, Qualified, Disqualified, and Avg Duration.</p>
              </div>
            </Card>
          </div>
        )}
      </div>

      <div className="row g-4 mt-1">
        {/* SECTION G: FOLLOW-UPS DUE TODAY */}
        <div className={showTeamMetrics ? "col-12 col-xl-6" : "col-12"}>
          <Card noPadding className="h-100">
            <CardHeader>
              <CardTitle>Follow-Ups Due Today</CardTitle>
            </CardHeader>
            <div className="mt-3">
              <DataTable 
                columns={followUpColumns} 
                data={followUps} 
                keyExtractor={(item) => item.id} 
                emptyStateTitle="No follow-ups due"
                emptyStateDescription="You have zero scheduled follow-ups for today."
              />
            </div>
          </Card>
        </div>

        {/* SECTION H: USER PERFORMANCE SUMMARY */}
        {showTeamMetrics && (
          <div className="col-12 col-xl-6">
            <Card noPadding className="h-100">
              <CardHeader>
                <CardTitle>User Performance Summary</CardTitle>
              </CardHeader>
              <div className="mt-3">
                <DataTable 
                  columns={userPerformanceColumns} 
                  data={userPerformance} 
                  keyExtractor={(item) => item.userId} 
                  emptyStateTitle="No performance data"
                  emptyStateDescription="Check back later to see user-wise assignment and conversion rates."
                />
              </div>
            </Card>
          </div>
        )}
      </div>

      {/* SECTION I: RECENT LEAD ACTIVITY */}
      <div className="row mt-1">
        <div className="col-12">
          <Card>
            <CardHeader className="px-0 pt-0">
              <CardTitle>Recent Lead Activity</CardTitle>
            </CardHeader>
            <div className="mt-4">
              <ActivityTimeline activities={activities} />
            </div>
          </Card>
        </div>
      </div>

      <LeadModal 
        isOpen={isLeadModalOpen} 
        onClose={() => setIsLeadModalOpen(false)} 
        onSuccess={() => {
          // Refresh KPIs when a new lead is created
          DashboardService.getKPIs().then(setKpis);
        }}
      />
    </div>
  );
}
