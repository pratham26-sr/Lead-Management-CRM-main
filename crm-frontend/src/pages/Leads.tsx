import { useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import api from '../services/axios';
import { PageHeader } from '../components/ui/PageHeader';
import { DataTable, type ColumnDef } from '../components/ui/DataTable';
import { Card } from '../components/ui/Card';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';
import { SearchInput } from '../components/ui/SearchInput';
import { Modal } from '../components/ui/Modal';
import { leadsService, type LeadItem } from '../services/leads.service';
import { LeadSourcesService } from '../services/lead-sources.service';
import { LeadStagesService } from '../services/lead-stages.service';
import { campaignService, type Campaign } from '../services/campaign.service';
import { useAuth } from '../contexts/AuthContext';

// ─── Enum option arrays ────────────────────────────────────────────────────────

const AI_CALL_STATUS_OPTIONS = [
  { value: 'PENDING', label: 'Pending' },
  { value: 'IN_PROGRESS', label: 'In Progress' },
  { value: 'COMPLETED', label: 'Completed' },
  { value: 'FAILED', label: 'Failed' },
  { value: 'SKIPPED', label: 'Skipped' },
] as const;

export function Leads() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);

  // Filters state
  const [search, setSearch] = useState('');
  const [selectedSourceId, setSelectedSourceId] = useState('');
  const [selectedStageId, setSelectedStageId] = useState('');
  const [selectedCampaignId, setSelectedCampaignId] = useState('');

  // Dropdown options
  const [allSources, setAllSources] = useState<any[]>([]);
  const [activeSources, setActiveSources] = useState<any[]>([]);
  const [allStages, setAllStages] = useState<any[]>([]);
  const [activeStages, setActiveStages] = useState<any[]>([]);
  const [allCampaigns, setAllCampaigns] = useState<Campaign[]>([]);
  const [activeCampaigns, setActiveCampaigns] = useState<Campaign[]>([]);
  const [users, setUsers] = useState<any[]>([]);

  // Create/Edit Modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<LeadItem | null>(null);
  const [saving, setSaving] = useState(false);

  // Form Field states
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
  const [formBudget, setFormBudget] = useState('');
  const [formTimeline, setFormTimeline] = useState('');
  const [formRemarks, setFormRemarks] = useState('');
  const [formLeadSourceId, setFormLeadSourceId] = useState('');
  const [formLeadStageId, setFormLeadStageId] = useState('');
  const [formCampaignId, setFormCampaignId] = useState('');
  const [formAssignedToId, setFormAssignedToId] = useState('');
  const [formPriority, setFormPriority] = useState('MEDIUM');
  const [formAiCallStatus, setFormAiCallStatus] = useState('');

  // Warnings and errors
  const [formError, setFormError] = useState('');
  const [formWarning, setFormWarning] = useState('');

  // Fetch leads list
  const fetchLeads = useCallback(async () => {
    try {
      setLoading(true);
      const params = {
        page,
        limit,
        search: search || undefined,
        leadSourceId: selectedSourceId || undefined,
        leadStageId: selectedStageId || undefined,
        campaignId: selectedCampaignId || undefined,
        sortBy: 'createdAt',
        sortOrder: 'desc',
      };
      const res = await leadsService.getLeads(params);
      setLeads(res.data || []);
      setTotal(res.meta?.total || 0);
    } catch {
      setLeads([]);
      setTotal(0);
    } finally {
      setLoading(false);
    }
  }, [page, limit, search, selectedSourceId, selectedStageId, selectedCampaignId]);

  // FIX 8: 300ms debounce on search changes only
  useEffect(() => {
    const t = setTimeout(() => fetchLeads(), 300);
    return () => clearTimeout(t);
  }, [fetchLeads]);

  // Load dropdown lists on mount
  useEffect(() => {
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
    }).catch(() => {
      setUsers([]);
    });
  }, []);

  // Form Validation & Duplicate Checks
  const handleMobileBlur = async () => {
    if (!formMobileNumber.trim()) return;
    try {
      const res = await leadsService.checkMobile(formMobileNumber.trim());
      if (res.exists && (!editingLead || res.lead?.id !== editingLead.id)) {
        setFormWarning(`Duplicate mobile number check: Already in use by lead "${res.lead?.leadName}". (Non-blocking warning)`);
      } else {
        setFormWarning('');
      }
    } catch {
      setFormWarning('');
    }
  };

  const openCreateModal = () => {
    setEditingLead(null);
    setFormLeadName('');
    setFormCompanyName('');
    setFormMobileNumber('');
    setFormAlternateMobileNumber('');
    setFormEmail('');
    setFormCity('');
    setFormState('');
    setFormCountry('');
    setFormBusinessType('');
    setFormRequirementType('');
    setFormBudget('');
    setFormTimeline('');
    setFormRemarks('');
    setFormLeadSourceId('');
    setFormLeadStageId('');
    setFormCampaignId('');
    setFormAssignedToId('');
    setFormPriority('MEDIUM');
    setFormAiCallStatus('');
    setFormError('');
    setFormWarning('');
    setIsModalOpen(true);
  };

  const openEditModal = (lead: LeadItem, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingLead(lead);
    setFormLeadName(lead.leadName);
    setFormCompanyName(lead.companyName || '');
    setFormMobileNumber(lead.mobileNumber);
    setFormAlternateMobileNumber(lead.alternateMobileNumber || '');
    setFormEmail(lead.email || '');
    setFormCity(lead.city || '');
    setFormState(lead.state || '');
    setFormCountry(lead.country || '');
    setFormBusinessType(lead.businessType || '');
    setFormRequirementType(lead.requirementType || '');
    setFormBudget(lead.budget !== null ? String(lead.budget) : '');
    setFormTimeline(lead.timeline || '');
    setFormRemarks(lead.remarks || '');
    setFormLeadSourceId(lead.leadSource?.id || '');
    setFormLeadStageId(lead.leadStage?.id || '');
    setFormCampaignId(lead.campaign?.id || '');
    setFormAssignedToId(lead.assignedTo?.id || '');
    setFormPriority(lead.priority || 'MEDIUM');
    setFormAiCallStatus(lead.aiCallStatus || '');
    setFormError('');
    setFormWarning('');
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingLead(null);
  };

  const handleSave = async () => {
    if (!formLeadName.trim()) {
      setFormError('Lead Name is required');
      return;
    }
    if (!formMobileNumber.trim()) {
      setFormError('Mobile Number is required');
      return;
    }

    setSaving(true);
    setFormError('');

    const payload: Record<string, any> = {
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
      budget: formBudget.trim() ? Number(formBudget) : undefined,
      timeline: formTimeline.trim() || undefined,
      remarks: formRemarks.trim() || undefined,
      leadSourceId: formLeadSourceId === '' ? null : (formLeadSourceId || undefined),
      leadStageId: formLeadStageId === '' ? null : (formLeadStageId || undefined),
      campaignId: formCampaignId === '' ? null : (formCampaignId || undefined),
      assignedToId: formAssignedToId === '' ? null : (formAssignedToId || undefined),
      priority: formPriority,
    };

    // Only include aiCallStatus if a value is chosen
    if (formAiCallStatus) {
      payload.aiCallStatus = formAiCallStatus;
    }

    try {
      if (editingLead) {
        await leadsService.updateLead(editingLead.id, payload);
        toast.success('Lead updated successfully');
      } else {
        await leadsService.createLead(payload);
        toast.success('Lead created successfully');
      }
      closeModal();
      fetchLeads();
    } catch (err: any) {
      const msg = err.response?.data?.message || 'Failed to save lead';
      setFormError(msg);
      toast.error(msg);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (lead: LeadItem, e: React.MouseEvent) => {
    e.stopPropagation();
    if (!window.confirm(`Are you sure you want to delete lead "${lead.leadName}"?`)) return;
    try {
      await leadsService.deleteLead(lead.id);
      toast.success(`Lead "${lead.leadName}" deleted`);
      fetchLeads();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to delete lead');
    }
  };

  // Build options including inactive current selection (Historical consistency)
  const sourceOptions = activeSources.slice();
  if (editingLead && editingLead.leadSource) {
    if (!activeSources.some((s) => s.id === editingLead.leadSource?.id)) {
      const fullSource = allSources.find((s) => s.id === editingLead.leadSource?.id);
      if (fullSource) sourceOptions.push(fullSource);
    }
  }

  const stageOptions = activeStages.slice();
  if (editingLead && editingLead.leadStage) {
    if (!activeStages.some((s) => s.id === editingLead.leadStage?.id)) {
      const fullStage = allStages.find((s) => s.id === editingLead.leadStage?.id);
      if (fullStage) stageOptions.push(fullStage);
    }
  }

  const campaignOptions = activeCampaigns.slice();
  if (editingLead && editingLead.campaign) {
    if (!activeCampaigns.some((c) => c.id === editingLead.campaign?.id)) {
      const fullCampaign = allCampaigns.find((c) => c.id === editingLead.campaign?.id);
      if (fullCampaign) campaignOptions.push(fullCampaign);
    }
  }

  // DataTable columns configuration
  const columns: ColumnDef<LeadItem>[] = [
    {
      header: 'Lead Name',
      accessorKey: 'leadName',
      className: 'fw-semibold text-dark',
    },
    {
      header: 'Company',
      cell: (item) => <span className="text-muted-dark">{item.companyName || '—'}</span>,
    },
    {
      header: 'Mobile Number',
      accessorKey: 'mobileNumber',
    },
    {
      header: 'Lead Source',
      cell: (item) => (
        <span className="text-muted-dark">
          {item.leadSource?.name ? (
            <span>
              {item.leadSource.name}{' '}
              {allSources.find((s) => s.id === item.leadSource?.id)?.isActive === false && (
                <span className="badge bg-secondary-subtle text-secondary small ms-1" style={{ fontSize: '10px' }}>Inactive</span>
              )}
            </span>
          ) : (
            '—'
          )}
        </span>
      ),
    },
    {
      header: 'Lead Stage',
      cell: (item) => (
        <Badge variant="neutral" className="border-secondary-subtle">
          {item.leadStage?.name || '—'}
        </Badge>
      ),
    },
    {
      header: 'Campaign',
      cell: (item) => (
        <span className="text-muted-dark">
          {item.campaign?.name || '—'}
        </span>
      ),
    },
    {
      header: 'Assigned Agent',
      cell: (item) => (
        <span className="text-muted-dark">
          {item.assignedTo ? `${item.assignedTo.firstName} ${item.assignedTo.lastName}` : 'Unassigned'}
        </span>
      ),
    },
    {
      header: 'Created At',
      cell: (item) => <span className="text-muted-dark">{new Date(item.createdAt).toLocaleDateString()}</span>,
    },
    {
      header: 'Actions',
      cell: (item) => (
        <div className="d-flex gap-1" onClick={(e) => e.stopPropagation()}>
          <button
            className="btn btn-sm btn-link text-primary text-decoration-none p-1"
            title="Edit"
            onClick={(e) => openEditModal(item, e)}
          >
            <i className="bi bi-pencil"></i>
          </button>
          <button
            className="btn btn-sm btn-link text-danger text-decoration-none p-1"
            title="Delete"
            onClick={(e) => handleDelete(item, e)}
          >
            <i className="bi bi-trash"></i>
          </button>
        </div>
      ),
    },
  ];

  return (
    <div className="d-flex flex-column gap-4 pb-5">
      <PageHeader
        title="Leads Management"
        description="View and manage prospective client relationships"
        actions={
          <div className="d-flex gap-2">
            {user?.role !== 'SALES_USER' && (
              <Button
                variant="outline"
                icon={<i className="bi bi-cloud-upload me-1"></i>}
                onClick={() => navigate('/leads/upload')}
              >
                Excel Import
              </Button>
            )}
            <Button
              variant="primary"
              icon={<i className="bi bi-plus-lg me-1"></i>}
              onClick={openCreateModal}
            >
              Add Lead
            </Button>
          </div>
        }
      />

      {/* FILTER PANEL */}
      <Card noPadding>
        <div className="p-3 border-bottom bg-light bg-opacity-25">
          <div className="row g-3">
            <div className="col-12 col-md-4">
              <SearchInput
                placeholder="Search by name, company, or mobile number..."
                value={search}
                onChange={(e) => {
                  setSearch(e.target.value);
                  setPage(1);
                }}
              />
            </div>
            <div className="col-6 col-md-3">
              <select
                className="form-select border shadow-none"
                value={selectedSourceId}
                onChange={(e) => {
                  setSelectedSourceId(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Lead Sources (Active)</option>
                {activeSources.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-6 col-md-3">
              <select
                className="form-select border shadow-none"
                value={selectedStageId}
                onChange={(e) => {
                  setSelectedStageId(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Lead Stages (Active)</option>
                {activeStages.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
            <div className="col-6 col-md-2">
              <select
                className="form-select border shadow-none"
                value={selectedCampaignId}
                onChange={(e) => {
                  setSelectedCampaignId(e.target.value);
                  setPage(1);
                }}
              >
                <option value="">All Campaigns</option>
                {activeCampaigns.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </div>
            {(search || selectedSourceId || selectedStageId || selectedCampaignId) && (
              <div className="col-12 col-md-2 d-flex">
                <Button
                  variant="outline"
                  size="sm"
                  className="w-100 text-muted-dark border"
                  onClick={() => {
                    setSearch('');
                    setSelectedSourceId('');
                    setSelectedStageId('');
                    setSelectedCampaignId('');
                    setPage(1);
                  }}
                >
                  Clear Filters
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* DATA TABLE */}
        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border spinner-border-sm text-primary" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
          </div>
        ) : (
          <>
            <DataTable
              columns={columns}
              data={leads}
              keyExtractor={(item) => item.id}
              emptyStateTitle="No leads in CRM"
              emptyStateDescription="Add manual lead entries or import from Excel files to begin pipeline operations."
              onRowClick={(item) => navigate(`/leads/${item.id}`)}
            />

            {/* SIMPLE PAGINATION FOOTER */}
            {total > limit && (
              <div className="p-3 border-top d-flex justify-content-between align-items-center">
                <span className="small text-muted-dark">
                  Showing {leads.length} of {total} leads
                </span>
                <div className="d-flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page === 1}
                    onClick={() => setPage((prev) => prev - 1)}
                  >
                    Previous
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    disabled={page * limit >= total}
                    onClick={() => setPage((prev) => prev + 1)}
                  >
                    Next
                  </Button>
                </div>
              </div>
            )}
          </>
        )}
      </Card>

      {/* CREATE / EDIT MODAL FORM */}
      <Modal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={editingLead ? 'Edit Lead Profile' : 'Add Manual Lead Entry'}
        size="lg"
        footer={
          <div className="d-flex gap-2 w-100 justify-content-end">
            <Button variant="outline" onClick={closeModal}>Cancel</Button>
            <Button variant="primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving...' : editingLead ? 'Save Changes' : 'Create Lead'}
            </Button>
          </div>
        }
      >
        {formError && (
          <div className="alert alert-danger py-2 small mb-3">{formError}</div>
        )}
        {formWarning && (
          <div className="alert alert-warning py-2 small mb-3 border-warning border-opacity-25">{formWarning}</div>
        )}

        <div className="row g-3">
          {/* Section: Basic Contacts */}
          <div className="col-12 col-md-6">
            <label className="form-label fw-medium small">Lead Name <span className="text-danger">*</span></label>
            <input
              type="text"
              className="form-control"
              placeholder="Full name of primary contact"
              value={formLeadName}
              onChange={(e) => setFormLeadName(e.target.value)}
              maxLength={200}
            />
          </div>

          <div className="col-12 col-md-6">
            <label className="form-label fw-medium small">Company Name</label>
            <input
              type="text"
              className="form-control"
              placeholder="Employer / Corporate entity"
              value={formCompanyName}
              onChange={(e) => setFormCompanyName(e.target.value)}
              maxLength={200}
            />
          </div>

          <div className="col-12 col-md-6">
            <label className="form-label fw-medium small">Mobile Number <span className="text-danger">*</span></label>
            <input
              type="text"
              className="form-control"
              placeholder="e.g. +1234567890"
              value={formMobileNumber}
              onChange={(e) => setFormMobileNumber(e.target.value)}
              onBlur={handleMobileBlur}
              maxLength={20}
            />
          </div>

          <div className="col-12 col-md-6">
            <label className="form-label fw-medium small">Alternate Mobile Number</label>
            <input
              type="text"
              className="form-control"
              placeholder="Optional secondary phone number"
              value={formAlternateMobileNumber}
              onChange={(e) => setFormAlternateMobileNumber(e.target.value)}
              maxLength={20}
            />
          </div>

          <div className="col-12">
            <label className="form-label fw-medium small">Email Address</label>
            <input
              type="email"
              className="form-control"
              placeholder="contact@company.com"
              value={formEmail}
              onChange={(e) => setFormEmail(e.target.value)}
              maxLength={255}
            />
          </div>

          {/* Section: Location info */}
          <div className="col-12 col-md-4">
            <label className="form-label fw-medium small">City</label>
            <input type="text" className="form-control" value={formCity} onChange={(e) => setFormCity(e.target.value)} maxLength={100} />
          </div>
          <div className="col-12 col-md-4">
            <label className="form-label fw-medium small">State</label>
            <input type="text" className="form-control" value={formState} onChange={(e) => setFormState(e.target.value)} maxLength={100} />
          </div>
          <div className="col-12 col-md-4">
            <label className="form-label fw-medium small">Country</label>
            <input type="text" className="form-control" value={formCountry} onChange={(e) => setFormCountry(e.target.value)} maxLength={100} />
          </div>

          {/* Section: Context requirements */}
          <div className="col-12 col-md-6">
            <label className="form-label fw-medium small">Business Type</label>
            <input type="text" className="form-control" placeholder="e.g. Retail, SaaS" value={formBusinessType} onChange={(e) => setFormBusinessType(e.target.value)} maxLength={100} />
          </div>
          <div className="col-12 col-md-6">
            <label className="form-label fw-medium small">Requirement Type</label>
            <input type="text" className="form-control" placeholder="e.g. CRM migration" value={formRequirementType} onChange={(e) => setFormRequirementType(e.target.value)} maxLength={100} />
          </div>

          {/* Section: Config parameters */}
          <div className="col-12 col-md-6">
            <label className="form-label fw-medium small">Lead Source</label>
            <select className="form-select" value={formLeadSourceId} onChange={(e) => setFormLeadSourceId(e.target.value)}>
              <option value="">No Source</option>
              {sourceOptions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} {!s.isActive && '(Inactive)'}
                </option>
              ))}
            </select>
          </div>

          <div className="col-12 col-md-6">
            <label className="form-label fw-medium small">Lead Stage</label>
            <select className="form-select" value={formLeadStageId} onChange={(e) => setFormLeadStageId(e.target.value)}>
              <option value="">No Stage (Defaults on save)</option>
              {stageOptions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} {!s.isActive && '(Inactive)'}
                </option>
              ))}
            </select>
          </div>

          <div className="col-12 col-md-6">
            <label className="form-label fw-medium small">Campaign</label>
            <select className="form-select" value={formCampaignId} onChange={(e) => setFormCampaignId(e.target.value)}>
              <option value="">No Campaign</option>
              {campaignOptions.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} {c.status !== 'ACTIVE' && '(Inactive)'}
                </option>
              ))}
            </select>
          </div>

          <div className="col-12 col-md-6">
            <label className="form-label fw-medium small">Budget (USD)</label>
            <input
              type="number"
              className="form-control"
              placeholder="Available funds"
              value={formBudget}
              onChange={(e) => setFormBudget(e.target.value)}
              min="0"
            />
          </div>

          <div className="col-12 col-md-6">
            <label className="form-label fw-medium small">Timeline</label>
            <input type="text" className="form-control" placeholder="e.g. Immediate, 3 months" value={formTimeline} onChange={(e) => setFormTimeline(e.target.value)} maxLength={100} />
          </div>

          {/* FIX 7: AI Call Status dropdown */}
          <div className="col-12 col-md-6">
            <label className="form-label fw-medium small">AI Call Status</label>
            <select
              className="form-select"
              value={formAiCallStatus}
              onChange={(e) => setFormAiCallStatus(e.target.value)}
            >
              <option value="">Not Set</option>
              {AI_CALL_STATUS_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          {user?.role !== 'SALES_USER' && (
            <div className="col-12 col-md-6">
              <label className="form-label fw-medium small">Assign Lead to Agent</label>
              <select className="form-select" value={formAssignedToId} onChange={(e) => setFormAssignedToId(e.target.value)}>
                <option value="">Keep Unassigned</option>
                {users.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.firstName} {u.lastName} ({u.role})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="col-12 col-md-6">
            <label className="form-label fw-medium small">Priority</label>
            <select className="form-select" value={formPriority} onChange={(e) => setFormPriority(e.target.value)}>
              <option value="LOW">Low</option>
              <option value="MEDIUM">Medium</option>
              <option value="HIGH">High</option>
            </select>
          </div>

          <div className="col-12">
            <label className="form-label fw-medium small">Remarks / Details</label>
            <textarea
              className="form-control"
              placeholder="Context notes regarding lead requirements"
              value={formRemarks}
              onChange={(e) => setFormRemarks(e.target.value)}
              rows={3}
              maxLength={5000}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
}
