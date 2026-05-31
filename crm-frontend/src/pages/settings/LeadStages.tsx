import { useState, useEffect, useCallback } from 'react';
import { PageHeader } from '../../components/ui/PageHeader';
import { DataTable, type ColumnDef } from '../../components/ui/DataTable';
import { Card } from '../../components/ui/Card';
import { Badge } from '../../components/ui/Badge';
import { Button } from '../../components/ui/Button';
import { SearchInput } from '../../components/ui/SearchInput';
import { Modal } from '../../components/ui/Modal';
import { LeadStagesService, type LeadStageItem } from '../../services/lead-stages.service';

export function LeadStages() {
  const [stages, setStages] = useState<LeadStageItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingStage, setEditingStage] = useState<LeadStageItem | null>(null);
  const [formName, setFormName] = useState('');
  const [formSequence, setFormSequence] = useState(0);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const fetchStages = useCallback(async () => {
    try {
      setLoading(true);
      const res = await LeadStagesService.list({ search: search || undefined, limit: 100, sortBy: 'sequence', sortOrder: 'asc' });
      setStages(res.data || []);
    } catch {
      setStages([]);
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    fetchStages();
  }, [fetchStages]);

  const openCreateModal = () => {
    setEditingStage(null);
    setFormName('');
    // Default sequence is max + 1
    const maxSeq = stages.length > 0 ? Math.max(...stages.map((s) => s.sequence)) : -1;
    setFormSequence(maxSeq + 1);
    setFormError('');
    setIsModalOpen(true);
  };

  const openEditModal = (stage: LeadStageItem) => {
    setEditingStage(stage);
    setFormName(stage.name);
    setFormSequence(stage.sequence);
    setFormError('');
    setIsModalOpen(true);
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setEditingStage(null);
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
      if (editingStage) {
        await LeadStagesService.update(editingStage.id, {
          name: formName.trim(),
          sequence: formSequence,
        });
      } else {
        await LeadStagesService.create({
          name: formName.trim(),
          sequence: formSequence,
        });
      }
      closeModal();
      fetchStages();
    } catch (err: unknown) {
      const error = err as { response?: { data?: { message?: string } } };
      setFormError(error.response?.data?.message || 'An error occurred');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (stage: LeadStageItem) => {
    try {
      await LeadStagesService.toggleActive(stage.id, !stage.isActive);
      fetchStages();
    } catch {
      // silently fail
    }
  };

  const handleDelete = async (stage: LeadStageItem) => {
    if (!window.confirm(`Are you sure you want to delete "${stage.name}"? This action cannot be undone.`)) return;
    try {
      await LeadStagesService.delete(stage.id);
      fetchStages();
    } catch {
      // silently fail
    }
  };

  const handleMoveUp = async (index: number) => {
    if (index === 0) return;
    const reordered = [...stages];
    // Swap sequence values between current and previous
    const updates = [
      { id: reordered[index].id, sequence: reordered[index - 1].sequence },
      { id: reordered[index - 1].id, sequence: reordered[index].sequence },
    ];
    try {
      await LeadStagesService.reorder(updates);
      fetchStages();
    } catch {
      // silently fail
    }
  };

  const handleMoveDown = async (index: number) => {
    if (index === stages.length - 1) return;
    const reordered = [...stages];
    const updates = [
      { id: reordered[index].id, sequence: reordered[index + 1].sequence },
      { id: reordered[index + 1].id, sequence: reordered[index].sequence },
    ];
    try {
      await LeadStagesService.reorder(updates);
      fetchStages();
    } catch {
      // silently fail
    }
  };

  const columns: ColumnDef<LeadStageItem>[] = [
    {
      header: 'Order',
      cell: (item) => {
        const index = stages.findIndex((s) => s.id === item.id);
        return (
          <div className="d-flex gap-1">
            <button
              className="btn btn-sm btn-link text-muted text-decoration-none p-0"
              title="Move Up"
              disabled={index === 0}
              onClick={(e) => { e.stopPropagation(); handleMoveUp(index); }}
            >
              <i className="bi bi-chevron-up"></i>
            </button>
            <button
              className="btn btn-sm btn-link text-muted text-decoration-none p-0"
              title="Move Down"
              disabled={index === stages.length - 1}
              onClick={(e) => { e.stopPropagation(); handleMoveDown(index); }}
            >
              <i className="bi bi-chevron-down"></i>
            </button>
          </div>
        );
      },
    },
    {
      header: '#',
      cell: (item) => (
        <span className="text-muted small">{item.sequence}</span>
      ),
    },
    {
      header: 'Stage Name',
      accessorKey: 'name',
      className: 'fw-medium text-dark',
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
        title="Lead Stages"
        description="Manage your lead pipeline stages and their order"
        actions={
          <Button
            variant="primary"
            icon={<i className="bi bi-plus-lg me-1"></i>}
            onClick={openCreateModal}
          >
            Add Stage
          </Button>
        }
      />

      <Card noPadding>
        <div className="p-3 border-bottom">
          <div className="row align-items-center">
            <div className="col-12 col-md-4">
              <SearchInput
                placeholder="Search stages..."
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
            data={stages}
            keyExtractor={(item) => item.id}
            emptyStateTitle="No lead stages found"
            emptyStateDescription="Create your first lead stage to define your pipeline flow."
          />
        )}
      </Card>

      <Modal
        isOpen={isModalOpen}
        onClose={closeModal}
        title={editingStage ? 'Edit Lead Stage' : 'Create Lead Stage'}
        footer={
          <div className="d-flex gap-2 w-100 justify-content-end">
            <Button variant="outline" onClick={closeModal}>Cancel</Button>
            <Button variant="primary" onClick={handleSave} disabled={saving}>
              {saving ? 'Saving...' : editingStage ? 'Update' : 'Create'}
            </Button>
          </div>
        }
      >
        {formError && (
          <div className="alert alert-danger py-2 small mb-3">{formError}</div>
        )}
        <div className="mb-3">
          <label className="form-label fw-medium small">Stage Name <span className="text-danger">*</span></label>
          <input
            type="text"
            className="form-control"
            placeholder="e.g. New Lead, Qualified, Negotiation"
            value={formName}
            onChange={(e) => setFormName(e.target.value)}
            maxLength={100}
            autoFocus
          />
        </div>
        <div className="mb-3">
          <label className="form-label fw-medium small">Sequence Order</label>
          <input
            type="number"
            className="form-control"
            placeholder="0"
            value={formSequence}
            onChange={(e) => setFormSequence(parseInt(e.target.value) || 0)}
            min={0}
          />
          <div className="form-text">Lower numbers appear first in the pipeline.</div>
        </div>
      </Modal>
    </div>
  );
}
