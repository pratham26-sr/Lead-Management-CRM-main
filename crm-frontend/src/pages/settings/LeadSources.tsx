import { useState, useEffect, useCallback } from 'react';
import { PageHeader } from '../../components/ui/PageHeader';
import { DataTable, type ColumnDef } from '../../components/ui/DataTable';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { SearchInput } from '../../components/ui/SearchInput';
import { Modal } from '../../components/ui/Modal';
import { LeadSourcesService, type LeadSourceItem } from '../../services/lead-sources.service';

export function LeadSources() {
  const [sources, setSources] = useState<LeadSourceItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSource, setEditingSource] = useState<LeadSourceItem | null>(null);
  const [formName, setFormName] = useState('');
  const [formDescription, setFormDescription] = useState('');
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchSources = useCallback(async () => {
    try {
      setLoading(true);
      const res = await LeadSourcesService.list({ search: search || undefined, limit: 100, sortBy: 'name', sortOrder: 'asc' });
      setSources(res.data || []);
    } catch {
      setSources([]);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    fetchSources();
  }, [fetchSources]);

  const openCreateModal = () => {
    setEditingSource(null);
    setFormName('');
    setFormDescription('');
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (source: LeadSourceItem) => {
    setEditingSource(source);
    setFormName(source.name);
    setFormDescription(source.description || '');
    setFormError('');
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingSource(null);
    setFormError('');
  };

  const handleSave = async () => {
    if (!formName.trim()) {
      setFormError('Name is required');
      return;
    }
    if (formName.trim().length < 2) {
      setFormError('Name must be at least 2 characters');
      return;
    }

    try {
      setSaving(true);
      setFormError('');
      if (editingSource) {
        await LeadSourcesService.update(editingSource.id, {
          name: formName.trim(),
          description: formDescription.trim() || null,
        });
      } else {
        await LeadSourcesService.create({
          name: formName.trim(),
          description: formDescription.trim() || undefined,
        });
      }
      closeModal();
      fetchSources();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setFormError(error.response?.data?.message || 'An error occurred');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (source: LeadSourceItem) => {
    try {
      await LeadSourcesService.toggleActive(source.id, !source.isActive);
      fetchSources();
    } catch {
      // silently fail, could add toast later
    }
  };

  const handleDelete = async (source: LeadSourceItem) => {
    if (!window.confirm(`Are you sure you want to delete "${source.name}"? This action cannot be undone.`)) return;
    try {
      await LeadSourcesService.delete(source.id);
      fetchSources();
    } catch {
      // silently fail
    }
  };

  const columns: ColumnDef<LeadSourceItem>[] = [
    {
      header: 'Name',
      accessorKey: 'name',
      className: 'fw-medium text-dark',
    },
    {
      header: 'Description',
      cell: (item) => (
        <span className="text-muted-dark">{item.description || '—'}</span>
      ),
    },
    {
      header: 'Leads',
      cell: (item) => (
        <span className="fw-medium">{item._count.leads}</span>
      ),
    },
    {
      header: 'Status',
      cell: (item) => (
        <Badge variant={item.isActive ? 'success' : 'secondary'}>
          {item.isActive ? 'Active' : 'Inactive'}
        </Badge>
      ),
    },
    {
      header: 'Actions',
      cell: (item) => (
        <div className="d-flex gap-1">
          <button
            className="btn btn-sm btn-link text-primary text-decoration-none p-1"
            title="Edit"
            onClick={(e) => { e.stopPropagation(); openEditModal(item); }}
          >
            <i className="bi bi-pencil"></i>
          </button>
          <button
            className="btn btn-sm btn-link text-decoration-none p-1"
            title={item.isActive ? 'Deactivate' : 'Activate'}
            onClick={(e) => { e.stopPropagation(); handleToggleActive(item); }}
            style={{ color: item.isActive ? '#F59E0B' : '#10B981' }}
          >
            <i className={`bi ${item.isActive ? 'bi-pause-circle' : 'bi-play-circle'}`}></i>
          </button>
          <button
            className="btn btn-sm btn-link text-danger text-decoration-none p-1"
            title="Delete"
            onClick={(e) => { e.stopPropagation(); handleDelete(item); }}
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
        title="Lead Sources"
        description="Manage where your leads come from"
        actions={
          <Button
            variant="primary"
            icon={<i className="bi bi-plus-lg me-1"></i>}
            onClick={openCreateModal}
          >
            Add Source
          </Button>
        }
      />

      <Card noPadding>
        <div className="p-3 border-bottom">
          <div className="row align-items-center">
            <div className="col-12 col-md-4">
              <SearchInput
                placeholder="Search sources..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
          </div>
        </div>

        {loading ? (
          <div className="text-center py-5">
            <div className="spinner-border spinner-border-sm text-primary" role="status">
              <span className="visually-hidden">Loading...</span>
            </div>
          </div>
        ) : (
          <DataTable
            columns={columns}
            data={sources}
            keyExtractor={(item) => item.id}
            emptyStateTitle="No lead sources found"
            emptyStateDescription="Create your first lead source to start categorizing where your leads come from."
          />
        )}
      </Card>

      <Modal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={editingSource ? 'Edit Lead Source' : 'Create Lead Source'}
        footer={
          <div className="d-flex gap-2 w-100 justify-content-end">
            <Button variant="outline" onClick={closeModal}>Cancel</Button>
            <Button variant="primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving...' : editingSource ? 'Update' : 'Create'}
            </Button>
          </div>
        }
      >
        {formError && (
          <div className="alert alert-danger py-2 small mb-3">{formError}</div>
        )}
        <div className="mb-3">
          <label className="form-label fw-medium small">Name <span className="text-danger">*</span></label>
          <input
            type="text"
            className="form-control"
            placeholder="e.g. Google Ads, Referral, Trade Show"
            value={formName}
            onChange={(e) => setFormName(e.target.value)}
            maxLength={100}
            autoFocus
          />
        </div>
        <div className="mb-3">
          <label className="form-label fw-medium small">Description</label>
          <textarea
            className="form-control"
            placeholder="Optional description"
            value={formDescription}
            onChange={(e) => setFormDescription(e.target.value)}
            rows={3}
            maxLength={500}
          />
        </div>
      </Modal>
    </div>
  );
}
