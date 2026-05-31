import { useState, useEffect } from 'react';
import toast from 'react-hot-toast';
import { PageHeader } from '../components/ui/PageHeader';
import { StatCard } from '../components/ui/StatCard';
import { DataTable, type ColumnDef } from '../components/ui/DataTable';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { Drawer } from '../components/ui/Drawer';
import { Card } from '../components/ui/Card';
import { FollowUpService, type FollowUp } from '../services/followUp.service';
import api from '../services/axios';

interface LeadOption {
  id: string;
  leadName: string;
  mobileNumber: string;
}

interface UserOption {
  id: string;
  firstName: string;
  lastName: string;
}

export function FollowUps() {
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedTask, setSelectedTask] = useState<FollowUp | null>(null);
  const [isDrawerOpen, setIsDrawerOpen] = useState<boolean>(false);
  const [isNewTaskDrawerOpen, setIsNewTaskDrawerOpen] = useState<boolean>(false);

  // Dropdown data for lead and user selectors
  const [leadOptions, setLeadOptions] = useState<LeadOption[]>([]);
  const [userOptions, setUserOptions] = useState<UserOption[]>([]);

  // Stats
  const [totalTasks, setTotalTasks] = useState(0);
  const [pendingTasks, setPendingTasks] = useState(0);
  const [completedTasks, setCompletedTasks] = useState(0);

  // Form states for creation
  const [newLeadId, setNewLeadId] = useState('');
  const [newAssignedUserId, setNewAssignedUserId] = useState('');
  const [newDate, setNewDate] = useState('');
  const [newNotes, setNewNotes] = useState('');

  // Form states for rescheduling
  const [rescheduleDate, setRescheduleDate] = useState('');
  const [rescheduleNotes, setRescheduleNotes] = useState('');

  // Filters
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [dueTodayFilter, setDueTodayFilter] = useState<boolean>(false);

  const fetchFollowUps = async () => {
    setLoading(true);
    try {
      const params = {
        ...(statusFilter && { status: statusFilter }),
        ...(dueTodayFilter && { dueToday: true }),
      };
      const res = await FollowUpService.list(params);
      setFollowUps(res.data);
      
      // Calculate mini KPIs
      setTotalTasks(res.data.length);
      setPendingTasks(res.data.filter(t => t.status === 'PENDING').length);
      setCompletedTasks(res.data.filter(t => t.status === 'COMPLETED').length);
    } catch (err) {
      console.error('Failed to load follow-ups', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFollowUps();
  }, [statusFilter, dueTodayFilter]);

  // Fetch lead and user lists once on mount for the creation form dropdowns
  useEffect(() => {
    api.get('/leads', { params: { limit: 200 } }).then((res) => {
      const items: LeadOption[] = (res.data.data || []).map((l: any) => ({
        id: l.id,
        leadName: l.leadName,
        mobileNumber: l.mobileNumber,
      }));
      setLeadOptions(items);
    }).catch(() => {});

    api.get('/users').then((res) => {
      const items: UserOption[] = (res.data.data || []).map((u: any) => ({
        id: u.id,
        firstName: u.firstName,
        lastName: u.lastName,
      }));
      setUserOptions(items);
    }).catch(() => {});
  }, []);

  const handleRowClick = (task: FollowUp) => {
    setSelectedTask(task);
    setIsDrawerOpen(true);
  };

  const handleComplete = async (task: FollowUp) => {
    try {
      await FollowUpService.update(task.id, { status: 'COMPLETED' });
      toast.success('Follow-up saved');
      setIsDrawerOpen(false);
      fetchFollowUps();
    } catch (err: any) {
      console.error('Failed to complete follow-up', err);
      toast.error(err?.response?.data?.message || err?.message || 'Error updating status');
    }
  };

  const handleReschedule = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask || !rescheduleDate) return;

    try {
      await FollowUpService.update(selectedTask.id, {
        followUpDate: new Date(rescheduleDate).toISOString(),
        notes: rescheduleNotes,
      });
      toast.success('Follow-up saved');
      setIsDrawerOpen(false);
      setRescheduleDate('');
      setRescheduleNotes('');
      fetchFollowUps();
    } catch (err: any) {
      console.error('Failed to reschedule task', err);
      toast.error(err?.response?.data?.message || err?.message || 'Error rescheduling task. Date must be in the future.');
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLeadId || !newAssignedUserId || !newDate) {
      toast.error('Please fill out all required fields');
      return;
    }

    try {
      await FollowUpService.create({
        leadId: newLeadId,
        assignedUserId: newAssignedUserId,
        followUpDate: new Date(newDate).toISOString(),
        notes: newNotes,
      });
      toast.success('Follow-up saved');
      setIsNewTaskDrawerOpen(false);
      setNewLeadId('');
      setNewAssignedUserId('');
      setNewDate('');
      setNewNotes('');
      fetchFollowUps();
    } catch (err: any) {
      console.error('Failed to create follow-up', err);
      toast.error(err?.response?.data?.message || err?.message || 'Error creating follow-up. Verify selections are correct and date is in the future.');
    }
  };

  const handleDelete = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this follow-up?')) return;
    try {
      await FollowUpService.delete(id);
      toast.success('Follow-up deleted');
      setIsDrawerOpen(false);
      fetchFollowUps();
    } catch (err: any) {
      console.error('Failed to delete follow-up', err);
      toast.error(err?.response?.data?.message || err?.message || 'Error deleting follow-up');
    }
  };

  const columns: ColumnDef<FollowUp>[] = [
    { 
      header: 'Lead Name', 
      accessorKey: 'lead', 
      cell: (item) => (
        <div>
          <span className="fw-medium text-dark">{item.lead.leadName}</span>
          {item.lead.companyName && <span className="small text-muted d-block">{item.lead.companyName}</span>}
        </div>
      )
    },
    {
      header: 'Assigned User',
      cell: (item) => (
        <span className="text-muted-dark">{item.assignedUser.firstName} {item.assignedUser.lastName}</span>
      )
    },
    { 
      header: 'Follow-Up Date', 
      cell: (item) => (
        <span>{new Date(item.followUpDate).toLocaleString()}</span>
      )
    },
    {
      header: 'Status',
      cell: (item) => (
        <Badge variant={item.status === 'COMPLETED' ? 'success' : item.status === 'MISSED' ? 'danger' : 'warning'}>
          {item.status}
        </Badge>
      )
    }
  ];

  return (
    <div className="d-flex flex-column gap-4 pb-5">
      <PageHeader
        title="Follow-Ups Due"
        description="Schedule and monitor sales touchpoints and user-assigned follow-ups."
        actions={
          <Button variant="primary" icon={<i className="bi bi-plus-lg me-2"></i>} onClick={() => setIsNewTaskDrawerOpen(true)}>
            New Follow-Up
          </Button>
        }
      />

      {/* Stats Cards */}
      <div className="row g-3">
        <div className="col-12 col-md-4">
          <StatCard compact title="Total Follow-Ups" value={totalTasks} />
        </div>
        <div className="col-12 col-md-4">
          <StatCard compact title="Pending Touchpoints" value={pendingTasks} />
        </div>
        <div className="col-12 col-md-4">
          <StatCard compact title="Completed Actions" value={completedTasks} />
        </div>
      </div>

      {/* Filter Card */}
      <Card>
        <div className="d-flex align-items-center gap-3 flex-wrap">
          <div className="d-flex align-items-center gap-2">
            <span className="small text-muted text-uppercase fw-semibold">Status:</span>
            <select
              className="form-select form-select-sm shadow-none"
              style={{ width: '160px' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="PENDING">PENDING</option>
              <option value="COMPLETED">COMPLETED</option>
              <option value="MISSED">MISSED</option>
            </select>
          </div>

          <div className="form-check form-switch mt-1">
            <input
              className="form-check-input shadow-none cursor-pointer"
              type="checkbox"
              id="dueTodayCheck"
              checked={dueTodayFilter}
              onChange={(e) => setDueTodayFilter(e.target.checked)}
            />
            <label className="form-check-label small fw-semibold text-muted text-uppercase cursor-pointer" htmlFor="dueTodayCheck">
              Due Today Only
            </label>
          </div>
        </div>
      </Card>

      {/* Main Table */}
      <Card noPadding>
        {loading ? (
          <div className="text-center p-4">
            <div className="spinner-border" role="status"><span className="visually-hidden">Loading...</span></div>
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={followUps}
            keyExtractor={(item) => item.id}
            emptyStateTitle="No follow-ups scheduled"
            emptyStateDescription="Get started by scheduling your first client follow-up task."
            onRowClick={handleRowClick}
          />
        )}
      </Card>

      {/* Detail Drawer */}
      {selectedTask && (
        <Drawer
          isOpen={isDrawerOpen}
          onClose={() => setIsDrawerOpen(false)}
          title="Follow-Up Details"
          footer={
            <div className="d-flex justify-content-between">
              <Button variant="outline" className="text-danger" onClick={() => handleDelete(selectedTask.id)}>
                Delete Task
              </Button>
              {selectedTask.status === 'PENDING' && (
                <Button variant="primary" className="bg-success border-0" onClick={() => handleComplete(selectedTask)}>
                  Mark Completed
                </Button>
              )}
            </div>
          }
        >
          <div className="d-flex flex-column gap-4">
            <div>
              <label className="small text-muted text-uppercase fw-bold d-block mb-1">Lead Details</label>
              <h5 className="fw-bold mb-0 text-dark">{selectedTask.lead.leadName}</h5>
              <span className="small text-muted d-block">{selectedTask.lead.companyName || 'No Company'}</span>
              <span className="small text-muted d-block"><i className="bi bi-telephone me-1"></i> {selectedTask.lead.mobileNumber}</span>
            </div>

            <div>
              <label className="small text-muted text-uppercase fw-bold d-block mb-1">Assignee</label>
              <span className="text-dark fw-medium">{selectedTask.assignedUser.firstName} {selectedTask.assignedUser.lastName}</span>
              <span className="small text-muted d-block">{selectedTask.assignedUser.email}</span>
            </div>

            <div>
              <label className="small text-muted text-uppercase fw-bold d-block mb-1">Scheduled Date & Time</label>
              <span className="text-dark fw-semibold">{new Date(selectedTask.followUpDate).toLocaleString()}</span>
            </div>

            <div>
              <label className="small text-muted text-uppercase fw-bold d-block mb-1">Notes</label>
              <div className="p-3 bg-light rounded text-muted-dark small border">
                {selectedTask.notes || 'No description notes captured.'}
              </div>
            </div>

            {selectedTask.status === 'PENDING' && (
              <form onSubmit={handleReschedule} className="border-top pt-4 mt-2">
                <h6 className="fw-bold text-dark mb-3"><i className="bi bi-calendar-event me-2 text-primary"></i>Reschedule Follow-Up</h6>
                <div className="mb-3">
                  <label className="form-label small fw-semibold text-muted">New Date & Time</label>
                  <input
                    type="datetime-local"
                    className="form-control form-control-sm shadow-none"
                    required
                    value={rescheduleDate}
                    onChange={(e) => setRescheduleDate(e.target.value)}
                  />
                </div>
                <div className="mb-3">
                  <label className="form-label small fw-semibold text-muted">Notes / Reason</label>
                  <textarea
                    className="form-control form-control-sm shadow-none"
                    rows={3}
                    placeholder="Provide a rescheduling explanation..."
                    required
                    value={rescheduleNotes}
                    onChange={(e) => setRescheduleNotes(e.target.value)}
                  />
                </div>
                <Button type="submit" variant="primary" className="btn-sm">
                  Apply Reschedule
                </Button>
              </form>
            )}
          </div>
        </Drawer>
      )}

      {/* Creation Drawer */}
      <Drawer
        isOpen={isNewTaskDrawerOpen}
        onClose={() => setIsNewTaskDrawerOpen(false)}
        title="Schedule New Follow-Up"
      >
        <form onSubmit={handleCreate} className="d-flex flex-column gap-3">
          <div className="mb-3">
            <label className="form-label small fw-semibold text-muted">Lead (Required)</label>
            <select
              className="form-select form-select-sm shadow-none"
              required
              value={newLeadId}
              onChange={(e) => setNewLeadId(e.target.value)}
            >
              <option value="">— Select a lead —</option>
              {leadOptions.map((lead) => (
                <option key={lead.id} value={lead.id}>
                  {lead.leadName} - {lead.mobileNumber}
                </option>
              ))}
            </select>
          </div>

          <div className="mb-3">
            <label className="form-label small fw-semibold text-muted">Assigned User (Required)</label>
            <select
              className="form-select form-select-sm shadow-none"
              required
              value={newAssignedUserId}
              onChange={(e) => setNewAssignedUserId(e.target.value)}
            >
              <option value="">— Select a user —</option>
              {userOptions.map((user) => (
                <option key={user.id} value={user.id}>
                  {user.firstName} {user.lastName}
                </option>
              ))}
            </select>
          </div>

          <div className="mb-3">
            <label className="form-label small fw-semibold text-muted">Scheduled Date & Time (Required)</label>
            <input
              type="datetime-local"
              className="form-control form-control-sm shadow-none"
              required
              value={newDate}
              onChange={(e) => setNewDate(e.target.value)}
            />
          </div>

          <div className="mb-3">
            <label className="form-label small fw-semibold text-muted">Scheduling Notes</label>
            <textarea
              className="form-control form-control-sm shadow-none"
              rows={4}
              placeholder="Enter context, expectations, or discussion points..."
              value={newNotes}
              onChange={(e) => setNewNotes(e.target.value)}
            />
          </div>

          <Button type="submit" variant="primary" className="w-100">
            Schedule Task
          </Button>
        </form>
      </Drawer>
    </div>
  );
}
