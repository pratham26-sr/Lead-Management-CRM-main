import { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/axios';
import { PageHeader } from '../components/ui/PageHeader';
import { Card, CardHeader, CardTitle } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { ActivityTimeline } from '../components/ui/ActivityTimeline';
import { leadsService, type LeadItem } from '../services/leads.service';
import { LeadSourcesService } from '../services/lead-sources.service';
import { LeadStagesService } from '../services/lead-stages.service';
import { campaignService, type Campaign } from '../services/campaign.service';
import { type RecentActivity } from '../services/dashboard.service';
import { useAuth } from '../contexts/AuthContext';

// ─── Enum label maps ───────────────────────────────────────────────────────────

const QUALIFICATION_STATUS_LABELS: Record<string, string> = {
  QUALIFIED: 'Qualified',
  NOT_QUALIFIED: 'Not Qualified',
  INTERESTED_FUTURE: 'Interested (Future)',
  NOT_INTERESTED: 'Not Interested',
  INVALID_NUMBER: 'Invalid Number',
  NOT_REACHABLE: 'Not Reachable',
  CALL_BACK_LATER: 'Call Back Later',
  WRONG_NUMBER: 'Wrong Number',
  DUPLICATE: 'Duplicate',
};

const QUALIFICATION_STATUS_OPTIONS = [
  'QUALIFIED',
  'NOT_QUALIFIED',
  'INTERESTED_FUTURE',
  'NOT_INTERESTED',
  'INVALID_NUMBER',
  'NOT_REACHABLE',
  'CALL_BACK_LATER',
  'WRONG_NUMBER',
] as const;

const AI_CALL_STATUS_OPTIONS = [
  'PENDING',
  'IN_PROGRESS',
  'COMPLETED',
  'FAILED',
  'SKIPPED',
] as const;

const AI_CALL_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pending',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
  FAILED: 'Failed',
  SKIPPED: 'Skipped',
};

// ─── Activity type label/icon mapping ─────────────────────────────────────────

const ACTIVITY_TYPE_LABELS: Record<string, string> = {
  NOTE: 'Note',
  CALL: 'Call',
  MEETING: 'Meeting',
  STATUS_CHANGED: 'Status Changed',
  FOLLOW_UP_SCHEDULED: 'Follow-up Scheduled',
  ASSIGNMENT: 'Assigned',
  CONVERTED: 'Converted',
  // backend enum variants
  STATUS_CHANGE: 'Status Changed',
  ASSIGNMENT_CHANGE: 'Assigned',
  DOCUMENT_UPLOAD: 'Document Uploaded',
  SYSTEM: 'System',
  EMAIL: 'Email',
  TASK: 'Task',
};

export function LeadDetail() {
  const { user } = useAuth();
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [lead, setLead] = useState<LeadItem | null>(null);
  const [activities, setActivities] = useState<RecentActivity[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Edit mode toggle
  const [isEditMode, setIsEditMode] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');
  const [saveWarning, setSaveWarning] = useState('');

  // Dropdown lists
  const [allSources, setAllSources] = useState<any[]>([]);
  const [activeSources, setActiveSources] = useState<any[]>([]);
  const [allStages, setAllStages] = useState<any[]>([]);
  const [activeStages, setActiveStages] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [allCampaigns, setAllCampaigns] = useState<Campaign[]>([]);
  const [activeCampaigns, setActiveCampaigns] = useState<Campaign[]>([]);

  // Form fields
  const [formLeadName, setFormLeadName] = useState('');
  const [formCompanyName, setFormCompanyName] = useState('');
  const [formMobileNumber, setFormMobileNumber] = useState('');
  const [formAlternateMobileNumber, setFormAlternateMobileNumber] = useState('');
  const [formEmail, setFormEmail] = useState('');
  const [formCity, setFormCity] = useState('');
  const [formState, setFormState] = useState('');
  const [formCountry, setFormCountry] = useState('');
  const [formBusinessType, setFormBusinessType] = useState('');
  const [formRequirementType, setFormRequirementType] = useState('');
  const [formCurrentProcess, setFormCurrentProcess] = useState('');
  const [formBudget, setFormBudget] = useState('');
  const [formTimeline, setFormTimeline] = useState('');
  const [formRemarks, setFormRemarks] = useState('');
  const [formLeadSourceId, setFormLeadSourceId] = useState('');
  const [formLeadStageId, setFormLeadStageId] = useState('');
  const [formCampaignId, setFormCampaignId] = useState('');
  const [formAssignedToId, setFormAssignedToId] = useState('');
  const [formPriority, setFormPriority] = useState('MEDIUM');
  const [formQualificationStatus, setFormQualificationStatus] = useState('');
  const [formAiCallStatus, setFormAiCallStatus] = useState('');

  // Add Activity form
  const [noteType, setNoteType] = useState<'NOTE' | 'CALL' | 'EMAIL' | 'MEETING' | 'TASK'>('NOTE');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteDesc, setNoteDesc] = useState('');
  const [noteIsInternal, setNoteIsInternal] = useState(false);
  const [postingNote, setPostingNote] = useState(false);
  const [noteError, setNoteError] = useState('');

  // Mark as Lost prompt state
  const [showLostPrompt, setShowLostPrompt] = useState(false);
  const [lostReason, setLostReason] = useState('');
  const [markingLost, setMarkingLost] = useState(false);
  const [markingConverted, setMarkingConverted] = useState(false);

  const fetchLeadDetails = useCallback(async () => {
    if (!id) return;
    try {
      setLoading(true);
      setError('');
      const data = await leadsService.getLeadById(id);
      if (!data) {
        setError('Lead not found');
        return;
      }
      setLead(data);

      // Populate form
      setFormLeadName(data.leadName);
      setFormCompanyName(data.companyName || '');
      setFormMobileNumber(data.mobileNumber);
      setFormAlternateMobileNumber(data.alternateMobileNumber || '');
      setFormEmail(data.email || '');
      setFormCity(data.city || '');
      setFormState(data.state || '');
      setFormCountry(data.country || '');
      setFormBusinessType(data.businessType || '');
      setFormRequirementType(data.requirementType || '');
      setFormCurrentProcess(data.currentProcess || '');
      setFormBudget(data.budget !== null ? String(data.budget) : '');
      setFormTimeline(data.timeline || '');
      setFormRemarks(data.remarks || '');
      setFormLeadSourceId(data.leadSource?.id || '');
      setFormLeadStageId(data.leadStage?.id || '');
      setFormCampaignId(data.campaign?.id || '');
      setFormAssignedToId(data.assignedTo?.id || '');
      setFormPriority(data.priority || 'MEDIUM');
      setFormQualificationStatus(data.qualificationStatus || '');
      setFormAiCallStatus(data.aiCallStatus || '');

      // Fetch activities
      const actRes = await leadsService.getLeadActivities(id, { limit: 100 });
      const rawActivities = actRes.data || [];

      // Map to RecentActivity structure expected by ActivityTimeline
      const mapped: RecentActivity[] = rawActivities.map((act: any) => {
        // Map backend ActivityType enum values to RecentActivity types
        let actType: RecentActivity['type'] = 'CREATED';
        const t = act.type as string;
        if (t === 'STATUS_CHANGE' || t === 'STATUS_CHANGED') {
          actType = 'STATUS_CHANGED';
        } else if (t === 'ASSIGNMENT_CHANGE' || t === 'ASSIGNED') {
          actType = 'ASSIGNED';
        } else if (t === 'DOCUMENT_UPLOAD') {
          actType = 'UPLOADED';
        } else if (t === 'CALL') {
          actType = 'FOLLOW_UP_SCHEDULED';
        } else if (t === 'NOTE') {
          actType = 'CREATED';
        } else if (t === 'MEETING') {
          actType = 'STATUS_CHANGED';
        } else if (t === 'SYSTEM' && act.title?.toLowerCase().includes('created')) {
          actType = 'CREATED';
        } else if (t === 'SYSTEM' && act.title?.toLowerCase().includes('convert')) {
          actType = 'CONVERTED';
        }

        const typeLabel = ACTIVITY_TYPE_LABELS[t] || t;

        return {
          id: act.id,
          type: actType,
          description: `[${typeLabel}] ${act.title}${act.description ? `: ${act.description}` : ''}${act.isInternal ? ' [INTERNAL NOTE]' : ''}`,
          timestamp: new Date(act.createdAt).toLocaleString(),
          user: act.createdBy ? `${act.createdBy.firstName} ${act.createdBy.lastName}` : 'System',
        };
      });

      setActivities(mapped);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Failed to load lead details');
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    fetchLeadDetails();

    // Fetch config dropdown lists
    LeadSourcesService.list({ limit: 100 }).then((res) => {
      setAllSources(res.data || []);
      setActiveSources((res.data || []).filter((s: any) => s.isActive));
    }).catch(() => {});

    LeadStagesService.list({ limit: 100 }).then((res) => {
      setAllStages(res.data || []);
      setActiveStages((res.data || []).filter((s: any) => s.isActive));
    }).catch(() => {});

    campaignService.getCampaigns({ limit: 100 }).then((res) => {
      setAllCampaigns(res.data || []);
      setActiveCampaigns((res.data || []).filter((c) => c.status === 'ACTIVE'));
    }).catch(() => {});

    api.get('/users').then((res) => {
      setUsers(res.data.data || []);
    }).catch(() => {});
  }, [id, fetchLeadDetails]);

  const handleMobileBlur = async () => {
    if (!formMobileNumber.trim()) return;
    try {
      const res = await leadsService.checkMobile(formMobileNumber.trim());
      if (res.exists && res.lead?.id !== id) {
        setSaveWarning(`Duplicate mobile check: Mobile number already belongs to lead "${res.lead?.leadName}". (Non-blocking warning)`);
      } else {
        setSaveWarning('');
      }
    } catch {
      setSaveWarning('');
    }
  };

  const handleSave = async () => {
    if (!formLeadName.trim()) {
      setSaveError('Lead Name is required');
      return;
    }
    if (!formMobileNumber.trim()) {
      setSaveError('Mobile Number is required');
      return;
    }

    setSaving(true);
    setSaveError('');

    const payload = {
      leadName: formLeadName.trim(),
      companyName: formCompanyName.trim() || undefined,
      mobileNumber: formMobileNumber.trim(),
      alternateMobileNumber: formAlternateMobileNumber.trim() || undefined,
      email: formEmail.trim() || undefined,
      city: formCity.trim() || undefined,
      state: formState.trim() || undefined,
      country: formCountry.trim() || undefined,
      businessType: formBusinessType.trim() || undefined,
      requirementType: formRequirementType.trim() || undefined,
      currentProcess: formCurrentProcess.trim() || undefined,
      budget: formBudget.trim() ? Number(formBudget) : undefined,
      timeline: formTimeline.trim() || undefined,
      remarks: formRemarks.trim() || undefined,
      leadSourceId: formLeadSourceId === '' ? null : (formLeadSourceId || undefined),
      leadStageId: formLeadStageId === '' ? null : (formLeadStageId || undefined),
      campaignId: formCampaignId === '' ? null : (formCampaignId || undefined),
      assignedToId: formAssignedToId === '' ? null : (formAssignedToId || undefined),
      priority: formPriority,
      qualificationStatus: formQualificationStatus || undefined,
      aiCallStatus: formAiCallStatus || undefined,
    };

    try {
      const res = await leadsService.updateLead(id!, payload);
      setIsEditMode(false);
      toast.success('Lead updated successfully');
      fetchLeadDetails();
      if (res.warning) {
        toast('Warning: ' + res.warning, { icon: '⚠️' });
      }
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to update lead';
      setSaveError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!lead) return;
    if (!window.confirm(`Are you sure you want to delete lead "${lead.leadName}"?`)) return;
    try {
      await leadsService.deleteLead(lead.id);
      toast.success('Lead deleted');
      navigate('/leads');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to delete lead');
    }
  };

  const handleMarkConverted = async () => {
    if (!lead) return;
    setMarkingConverted(true);
    try {
      await leadsService.updateLead(lead.id, { qualificationStatus: 'QUALIFIED' });
      toast.success('Lead marked as converted');
      fetchLeadDetails();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to mark lead as converted');
    } finally {
      setMarkingConverted(false);
    }
  };

  const handleMarkLost = async () => {
    if (!lead) return;
    setMarkingLost(true);
    try {
      await leadsService.updateLead(lead.id, {
        qualificationStatus: 'NOT_QUALIFIED',
        lostReason: lostReason.trim() || undefined,
      });
      toast.success('Lead marked as lost');
      setShowLostPrompt(false);
      setLostReason('');
      fetchLeadDetails();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to mark lead as lost');
    } finally {
      setMarkingLost(false);
    }
  };

  const handleAddActivity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!noteTitle.trim()) {
      setNoteError('Activity Title is required');
      return;
    }

    setPostingNote(true);
    setNoteError('');

    try {
      await leadsService.addLeadActivity(id!, {
        type: noteType,
        title: noteTitle.trim(),
        description: noteDesc.trim() || undefined,
        isInternal: noteIsInternal,
      });

      setNoteTitle('');
      setNoteDesc('');
      setNoteIsInternal(false);
      toast.success('Activity entry added');

      // Refresh timeline
      fetchLeadDetails();
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to add activity log';
      setNoteError(msg);
      toast.error(msg);
    } finally {
      setPostingNote(false);
    }
  };

  // Build options including inactive current selection (Historical consistency)
  const sourceOptions = activeSources.slice();
  if (lead && lead.leadSource) {
    if (!activeSources.some((s) => s.id === lead.leadSource?.id)) {
      const fullSource = allSources.find((s) => s.id === lead.leadSource?.id);
      if (fullSource) sourceOptions.push(fullSource);
    }
  }

  const stageOptions = activeStages.slice();
  if (lead && lead.leadStage) {
    if (!activeStages.some((s) => s.id === lead.leadStage?.id)) {
      const fullStage = allStages.find((s) => s.id === lead.leadStage?.id);
      if (fullStage) stageOptions.push(fullStage);
    }
  }

  const campaignOptions = activeCampaigns.slice();
  if (lead && lead.campaign) {
    if (!activeCampaigns.some((c) => c.id === lead.campaign?.id)) {
      const fullCampaign = allCampaigns.find((c) => c.id === lead.campaign?.id);
      if (fullCampaign) campaignOptions.push(fullCampaign);
    }
  }

  const getPriorityBadgeVariant = (p: string) => {
    if (p === 'HIGH') return 'danger';
    if (p === 'MEDIUM') return 'warning';
    return 'neutral';
  };

  const getAICallBadgeVariant = (s: string) => {
    if (s === 'COMPLETED') return 'success';
    if (s === 'IN_PROGRESS') return 'info';
    if (s === 'FAILED') return 'danger';
    if (s === 'SKIPPED') return 'neutral';
    return 'warning'; // PENDING
  };

  const getQualBadgeVariant = (q: string) => {
    if (q === 'QUALIFIED') return 'success';
    if (q === 'NOT_QUALIFIED' || q === 'NOT_INTERESTED' || q === 'WRONG_NUMBER' || q === 'INVALID_NUMBER') return 'danger';
    return 'info';
  };

  if (loading) {
    return (
      <div className="d-flex align-items-center justify-content-center min-vh-50 py-5">
        <div className="spinner-border text-primary" role="status">
          <span className="visually-hidden">Loading...</span>
        </div>
      </div>
    );
  }

  if (error || !lead) {
    return (
      <div className="alert alert-danger my-4">
        <h4 className="alert-heading">Error Loading Lead Details</h4>
        <p className="mb-0">{error || 'Lead not found.'}</p>
        <hr />
        <Button variant="outline" onClick={() => navigate('/leads')}>Back to Leads</Button>
      </div>
    );
  }

  return (
    <div className="d-flex flex-column gap-4 pb-5">
      {/* HEADER SECTION */}
      <PageHeader
        title={lead.leadName}
        description={lead.companyName ? `at ${lead.companyName}` : 'Lead Profile Detail'}
        actions={
          <div className="d-flex gap-2 flex-wrap">
            <Button
              variant="outline"
              icon={<i className="bi bi-chevron-left me-1"></i>}
              onClick={() => navigate('/leads')}
            >
              Back to List
            </Button>
            {isEditMode ? (
              <>
                <Button
                  variant="outline"
                  onClick={() => {
                    setIsEditMode(false);
                    setSaveError('');
                    setSaveWarning('');
                  }}
                >
                  Cancel
                </Button>
                <Button variant="primary" onClick={handleSave} disabled={saving}>
                  {saving ? 'Saving...' : 'Save Changes'}
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" onClick={() => setIsEditMode(true)}>
                  Edit Profile
                </Button>
                <Button
                  variant="primary"
                  icon={<i className="bi bi-check-circle me-1"></i>}
                  onClick={handleMarkConverted}
                  disabled={markingConverted}
                >
                  {markingConverted ? 'Updating...' : 'Mark Converted'}
                </Button>
                <Button
                  variant="outline"
                  className="border-warning text-warning"
                  icon={<i className="bi bi-x-circle me-1"></i>}
                  onClick={() => setShowLostPrompt(true)}
                >
                  Mark Lost
                </Button>
                {user?.role !== 'SALES_USER' && (
                  <Button
                    variant="danger"
                    icon={<i className="bi bi-trash me-1"></i>}
                    onClick={handleDelete}
                  >
                    Delete
                  </Button>
                )}
              </>
            )}
          </div>
        }
      />

      {/* MARK AS LOST INLINE PROMPT */}
      {showLostPrompt && (
        <div className="alert alert-warning border-warning d-flex flex-column gap-2">
          <strong>Mark Lead as Lost</strong>
          <p className="mb-1 small">Optionally provide a reason for losing this lead.</p>
          <div className="d-flex gap-2 align-items-end flex-wrap">
            <input
              type="text"
              className="form-control form-control-sm"
              style={{ maxWidth: '360px' }}
              placeholder="Reason (optional)"
              value={lostReason}
              onChange={(e) => setLostReason(e.target.value)}
            />
            <Button
              variant="danger"
              size="sm"
              onClick={handleMarkLost}
              disabled={markingLost}
            >
              {markingLost ? 'Saving...' : 'Confirm Lost'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => { setShowLostPrompt(false); setLostReason(''); }}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}

      {/* METRICS & STATUS BADGES ROW */}
      <div className="d-flex flex-wrap gap-2 mb-1">
        <Badge variant={getPriorityBadgeVariant(lead.priority)} className="py-2 px-3">
          Priority: {lead.priority}
        </Badge>
        {lead.qualificationStatus && (
          <Badge variant={getQualBadgeVariant(lead.qualificationStatus)} className="py-2 px-3">
            Qualification: {QUALIFICATION_STATUS_LABELS[lead.qualificationStatus] ?? lead.qualificationStatus.replaceAll('_', ' ')}
          </Badge>
        )}
        {lead.aiCallStatus && (
          <Badge variant={getAICallBadgeVariant(lead.aiCallStatus)} className="py-2 px-3">
            AI Call: {AI_CALL_STATUS_LABELS[lead.aiCallStatus] ?? lead.aiCallStatus}
          </Badge>
        )}
        <Badge variant="neutral" className="py-2 px-3 text-dark">
          Created: {new Date(lead.createdAt).toLocaleDateString()}
        </Badge>
      </div>

      <div className="row g-4">
        {/* LEFT COLUMN: LEAD PROFILE DETAILS */}
        <div className="col-12 col-xl-8">
          <Card>
            <CardHeader className="border-bottom pb-3">
              <CardTitle>Contact & Requirement Information</CardTitle>
            </CardHeader>
            <div className="mt-3">
              {saveError && (
                <div className="alert alert-danger py-2 small mb-3">{saveError}</div>
              )}
              {saveWarning && (
                <div className="alert alert-warning py-2 small mb-3">{saveWarning}</div>
              )}

              <div className="row g-3">
                {/* Basic Details */}
                <div className="col-12 col-md-6">
                  <label className="form-label fw-semibold text-muted-dark small mb-1">Lead Name</label>
                  <input
                    type="text"
                    className="form-control bg-light bg-opacity-25"
                    disabled={!isEditMode}
                    value={formLeadName}
                    onChange={(e) => setFormLeadName(e.target.value)}
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label fw-semibold text-muted-dark small mb-1">Company Name</label>
                  <input
                    type="text"
                    className="form-control"
                    disabled={!isEditMode}
                    value={formCompanyName}
                    onChange={(e) => setFormCompanyName(e.target.value)}
                  />
                </div>

                <div className="col-12 col-md-6">
                  <label className="form-label fw-semibold text-muted-dark small mb-1">Mobile Number</label>
                  <input
                    type="text"
                    className="form-control"
                    disabled={!isEditMode}
                    value={formMobileNumber}
                    onChange={(e) => setFormMobileNumber(e.target.value)}
                    onBlur={handleMobileBlur}
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label fw-semibold text-muted-dark small mb-1">Alternate Mobile Number</label>
                  <input
                    type="text"
                    className="form-control"
                    disabled={!isEditMode}
                    value={formAlternateMobileNumber}
                    onChange={(e) => setFormAlternateMobileNumber(e.target.value)}
                  />
                </div>

                <div className="col-12">
                  <label className="form-label fw-semibold text-muted-dark small mb-1">Email Address</label>
                  <input
                    type="email"
                    className="form-control"
                    disabled={!isEditMode}
                    value={formEmail}
                    onChange={(e) => setFormEmail(e.target.value)}
                  />
                </div>

                {/* Geography */}
                <div className="col-12 col-md-4">
                  <label className="form-label fw-semibold text-muted-dark small mb-1">City</label>
                  <input
                    type="text"
                    className="form-control"
                    disabled={!isEditMode}
                    value={formCity}
                    onChange={(e) => setFormCity(e.target.value)}
                  />
                </div>
                <div className="col-12 col-md-4">
                  <label className="form-label fw-semibold text-muted-dark small mb-1">State</label>
                  <input
                    type="text"
                    className="form-control"
                    disabled={!isEditMode}
                    value={formState}
                    onChange={(e) => setFormState(e.target.value)}
                  />
                </div>
                <div className="col-12 col-md-4">
                  <label className="form-label fw-semibold text-muted-dark small mb-1">Country</label>
                  <input
                    type="text"
                    className="form-control"
                    disabled={!isEditMode}
                    value={formCountry}
                    onChange={(e) => setFormCountry(e.target.value)}
                  />
                </div>

                <hr className="my-4 text-muted opacity-25" />

                {/* Requirement Info */}
                <div className="col-12 col-md-6">
                  <label className="form-label fw-semibold text-muted-dark small mb-1">Business Type</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Retail, Healthcare"
                    disabled={!isEditMode}
                    value={formBusinessType}
                    onChange={(e) => setFormBusinessType(e.target.value)}
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label fw-semibold text-muted-dark small mb-1">Requirement Type</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. System Integration"
                    disabled={!isEditMode}
                    value={formRequirementType}
                    onChange={(e) => setFormRequirementType(e.target.value)}
                  />
                </div>

                {/* Current Process / Software — FIX 4 */}
                <div className="col-12">
                  <label className="form-label fw-semibold text-muted-dark small mb-1">Current Process / Software</label>
                  {isEditMode ? (
                    <input
                      type="text"
                      className="form-control"
                      placeholder="e.g. Excel, SAP, QuickBooks"
                      value={formCurrentProcess}
                      onChange={(e) => setFormCurrentProcess(e.target.value)}
                      maxLength={200}
                    />
                  ) : (
                    <p className="form-control-plaintext text-dark small">
                      {lead.currentProcess || <span className="text-muted fst-italic">Not specified</span>}
                    </p>
                  )}
                </div>

                <div className="col-12 col-md-6">
                  <label className="form-label fw-semibold text-muted-dark small mb-1">Lead Source</label>
                  <select
                    className="form-select"
                    disabled={!isEditMode}
                    value={formLeadSourceId}
                    onChange={(e) => setFormLeadSourceId(e.target.value)}
                  >
                    <option value="">No Source</option>
                    {sourceOptions.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} {!s.isActive && '(Inactive)'}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label fw-semibold text-muted-dark small mb-1">Lead Stage</label>
                  <select
                    className="form-select"
                    disabled={!isEditMode}
                    value={formLeadStageId}
                    onChange={(e) => setFormLeadStageId(e.target.value)}
                  >
                    <option value="">No Stage</option>
                    {stageOptions.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} {!s.isActive && '(Inactive)'}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Campaign — FIX 5: replaced free-text with dropdown */}
                <div className="col-12 col-md-6">
                  <label className="form-label fw-semibold text-muted-dark small mb-1">Campaign</label>
                  <select
                    className="form-select"
                    disabled={!isEditMode}
                    value={formCampaignId}
                    onChange={(e) => setFormCampaignId(e.target.value)}
                  >
                    <option value="">No Campaign</option>
                    {campaignOptions.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} {c.status !== 'ACTIVE' && '(Inactive)'}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="col-12 col-md-6">
                  <label className="form-label fw-semibold text-muted-dark small mb-1">Priority</label>
                  <select
                    className="form-select"
                    disabled={!isEditMode}
                    value={formPriority}
                    onChange={(e) => setFormPriority(e.target.value)}
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                  </select>
                </div>

                {/* Qualification Status — FIX 3: editable in edit mode */}
                <div className="col-12 col-md-6">
                  <label className="form-label fw-semibold text-muted-dark small mb-1">Qualification Status</label>
                  {isEditMode ? (
                    <select
                      className="form-select"
                      value={formQualificationStatus}
                      onChange={(e) => setFormQualificationStatus(e.target.value)}
                    >
                      <option value="">Not Set</option>
                      {QUALIFICATION_STATUS_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {QUALIFICATION_STATUS_LABELS[opt]}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p className="form-control-plaintext text-dark small">
                      {lead.qualificationStatus
                        ? (QUALIFICATION_STATUS_LABELS[lead.qualificationStatus] ?? lead.qualificationStatus.replaceAll('_', ' '))
                        : <span className="text-muted fst-italic">Not set</span>}
                    </p>
                  )}
                </div>

                {/* AI Call Status — FIX 3: editable in edit mode */}
                <div className="col-12 col-md-6">
                  <label className="form-label fw-semibold text-muted-dark small mb-1">AI Call Status</label>
                  {isEditMode ? (
                    <select
                      className="form-select"
                      value={formAiCallStatus}
                      onChange={(e) => setFormAiCallStatus(e.target.value)}
                    >
                      <option value="">Not Set</option>
                      {AI_CALL_STATUS_OPTIONS.map((opt) => (
                        <option key={opt} value={opt}>
                          {AI_CALL_STATUS_LABELS[opt]}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <p className="form-control-plaintext text-dark small">
                      {lead.aiCallStatus
                        ? (AI_CALL_STATUS_LABELS[lead.aiCallStatus] ?? lead.aiCallStatus)
                        : <span className="text-muted fst-italic">Not set</span>}
                    </p>
                  )}
                </div>

                <div className="col-12 col-md-6">
                  <label className="form-label fw-semibold text-muted-dark small mb-1">Budget (USD)</label>
                  <input
                    type="number"
                    className="form-control"
                    disabled={!isEditMode}
                    value={formBudget}
                    onChange={(e) => setFormBudget(e.target.value)}
                  />
                </div>
                <div className="col-12 col-md-6">
                  <label className="form-label fw-semibold text-muted-dark small mb-1">Timeline</label>
                  <input
                    type="text"
                    className="form-control"
                    placeholder="e.g. Immediate, 6 months"
                    disabled={!isEditMode}
                    value={formTimeline}
                    onChange={(e) => setFormTimeline(e.target.value)}
                  />
                </div>

                {user?.role !== 'SALES_USER' && (
                  <div className="col-12">
                    <label className="form-label fw-semibold text-muted-dark small mb-1">Assign Lead to Agent</label>
                    <select
                      className="form-select"
                      disabled={!isEditMode}
                      value={formAssignedToId}
                      onChange={(e) => setFormAssignedToId(e.target.value)}
                    >
                      <option value="">Keep Unassigned</option>
                      {users.map((u) => (
                        <option key={u.id} value={u.id}>
                          {u.firstName} {u.lastName} ({u.role})
                        </option>
                      ))}
                    </select>
                  </div>
                )}

                <div className="col-12">
                  <label className="form-label fw-semibold text-muted-dark small mb-1">Remarks / Requirements Details</label>
                  <textarea
                    className="form-control"
                    rows={4}
                    disabled={!isEditMode}
                    value={formRemarks}
                    onChange={(e) => setFormRemarks(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </Card>
        </div>

        {/* RIGHT COLUMN: TIMELINE & ADD NOTE PANEL */}
        <div className="col-12 col-xl-4 d-flex flex-column gap-4">
          {/* ADD TIMELINE LOG NOTE */}
          <Card>
            <CardHeader className="border-bottom pb-3">
              <CardTitle>Add Timeline Entry</CardTitle>
            </CardHeader>
            <form onSubmit={handleAddActivity} className="mt-3 d-flex flex-column gap-3">
              {noteError && (
                <div className="alert alert-danger py-1 small mb-0">{noteError}</div>
              )}

              <div>
                <label className="form-label fw-medium small mb-1">Activity Type</label>
                <select
                  className="form-select form-select-sm"
                  value={noteType}
                  onChange={(e) => setNoteType(e.target.value as any)}
                >
                  <option value="NOTE">Note</option>
                  <option value="CALL">Call</option>
                  <option value="EMAIL">Email Log</option>
                  <option value="MEETING">Meeting</option>
                  <option value="TASK">Task Assignment</option>
                </select>
              </div>

              <div>
                <label className="form-label fw-medium small mb-1">Title <span className="text-danger">*</span></label>
                <input
                  type="text"
                  className="form-control form-control-sm"
                  placeholder="Summary heading of activity"
                  value={noteTitle}
                  onChange={(e) => setNoteTitle(e.target.value)}
                  required
                />
              </div>

              <div>
                <label className="form-label fw-medium small mb-1">Description</label>
                <textarea
                  className="form-control form-control-sm"
                  placeholder="Detailed notes or discussion contents..."
                  rows={3}
                  value={noteDesc}
                  onChange={(e) => setNoteDesc(e.target.value)}
                />
              </div>

              <div className="form-check">
                <input
                  type="checkbox"
                  className="form-check-input shadow-none"
                  id="isInternalCheck"
                  checked={noteIsInternal}
                  onChange={(e) => setNoteIsInternal(e.target.checked)}
                />
                <label className="form-check-label small fw-medium text-muted-dark" htmlFor="isInternalCheck">
                  Internal Note (Admins Only)
                </label>
              </div>

              <Button
                variant="primary"
                size="sm"
                className="w-100 mt-1"
                type="submit"
                disabled={postingNote}
              >
                {postingNote ? 'Adding...' : 'Post Entry'}
              </Button>
            </form>
          </Card>

          {/* TIMELINE LOG DISPLAY */}
          <Card className="flex-grow-1">
            <CardHeader className="border-bottom pb-3">
              <CardTitle>Activity Log Timeline</CardTitle>
            </CardHeader>
            <div className="mt-3 overflow-auto" style={{ maxHeight: '500px' }}>
              <ActivityTimeline activities={activities} />
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
