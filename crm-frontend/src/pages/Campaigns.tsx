import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Card,
  Table,
  Button,
  Badge,
  Form,
  InputGroup,
  Dropdown,
  Spinner,
  Pagination,
} from 'react-bootstrap';
import { campaignService, type Campaign } from '../services/campaign.service';
import { CampaignDrawer } from './components/CampaignDrawer';

export function Campaigns() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const [showDrawer, setShowDrawer] = useState(false);
  const [selectedCampaign, setSelectedCampaign] = useState<Campaign | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ['campaigns', { page, search, status: statusFilter }],
    queryFn: () => campaignService.getCampaigns({ page, limit: 10, search: search || undefined, status: statusFilter || undefined }),
    placeholderData: (prev) => prev,
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: 'ACTIVE' | 'INACTIVE' }) =>
      campaignService.updateCampaignStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
    },
    onError: () => alert('Failed to update status'),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => campaignService.deleteCampaign(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
    },
    onError: (error: any) => {
      alert(error.response?.data?.message || 'Failed to delete campaign');
    },
  });

  const handleCreate = () => {
    setSelectedCampaign(null);
    setShowDrawer(true);
  };

  const handleEdit = (campaign: Campaign) => {
    setSelectedCampaign(campaign);
    setShowDrawer(true);
  };

  const handleDelete = (campaign: Campaign) => {
    if (window.confirm(`Are you sure you want to delete campaign "${campaign.name}"?`)) {
      deleteMutation.mutate(campaign.id);
    }
  };

  const handleToggleStatus = (campaign: Campaign) => {
    const newStatus = campaign.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    statusMutation.mutate({ id: campaign.id, status: newStatus });
  };

  return (
    <div className="container-fluid py-4">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h4 className="mb-1">Campaigns</h4>
          <p className="text-muted mb-0">Manage your marketing and calling campaigns</p>
        </div>
        <Button variant="primary" onClick={handleCreate} className="d-flex align-items-center gap-2">
          <i className="bi bi-plus-lg"></i> New Campaign
        </Button>
      </div>

      <Card className="border-0 shadow-sm">
        <Card.Body>
          <div className="d-flex gap-3 mb-4">
            <InputGroup style={{ maxWidth: '300px' }}>
              <InputGroup.Text className="bg-light border-end-0">
                <i className="bi bi-search text-muted"></i>
              </InputGroup.Text>
              <Form.Control
                type="text"
                placeholder="Search campaigns..."
                className="bg-light border-start-0"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </InputGroup>

            <Form.Select
              style={{ maxWidth: '200px' }}
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="">All Statuses</option>
              <option value="ACTIVE">Active</option>
              <option value="INACTIVE">Inactive</option>
            </Form.Select>
          </div>

          <div className="table-responsive">
            <Table hover className="align-middle">
              <thead className="bg-light">
                <tr>
                  <th>Campaign Name</th>
                  <th>Description</th>
                  <th>Status</th>
                  <th>Created</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={5} className="text-center py-5">
                      <Spinner animation="border" variant="primary" />
                    </td>
                  </tr>
                ) : !data?.data || data.data.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="text-center py-5 text-muted">
                      No campaigns found
                    </td>
                  </tr>
                ) : (
                  (data?.data || []).map((campaign) => (
                    <tr key={campaign.id}>
                      <td className="fw-medium">{campaign.name}</td>
                      <td>
                        <span className="text-muted text-truncate d-inline-block" style={{ maxWidth: '300px' }}>
                          {campaign.description || '-'}
                        </span>
                      </td>
                      <td>
                        <Badge
                          bg={campaign.status === 'ACTIVE' ? 'success' : 'secondary'}
                          className="px-2 py-1 rounded-pill fw-normal"
                        >
                          {campaign.status}
                        </Badge>
                      </td>
                      <td className="text-muted">
                        {new Date(campaign.createdAt).toLocaleDateString()}
                      </td>
                      <td className="text-end">
                        <Dropdown align="end">
                          <Dropdown.Toggle variant="light" size="sm" className="btn-icon">
                            <i className="bi bi-three-dots-vertical"></i>
                          </Dropdown.Toggle>
                          <Dropdown.Menu>
                            <Dropdown.Item onClick={() => handleEdit(campaign)}>
                              <i className="bi bi-pencil me-2 text-muted"></i> Edit Details
                            </Dropdown.Item>
                            <Dropdown.Item onClick={() => handleToggleStatus(campaign)}>
                              <i className="bi bi-power me-2 text-muted"></i>
                              {campaign.status === 'ACTIVE' ? 'Mark Inactive' : 'Mark Active'}
                            </Dropdown.Item>
                            <Dropdown.Divider />
                            <Dropdown.Item
                              className="text-danger"
                              onClick={() => handleDelete(campaign)}
                            >
                              <i className="bi bi-trash me-2"></i> Delete
                            </Dropdown.Item>
                          </Dropdown.Menu>
                        </Dropdown>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </Table>
          </div>

          {data?.meta && data.meta.totalPages > 1 && (
            <div className="d-flex justify-content-between align-items-center mt-4">
              <span className="text-muted small">
                Showing {((page - 1) * data.meta.limit) + 1} to{' '}
                {Math.min(page * data.meta.limit, data.meta.total)} of {data.meta.total} campaigns
              </span>
              <Pagination className="mb-0">
                <Pagination.Prev
                  disabled={page === 1}
                  onClick={() => setPage((p) => p - 1)}
                />
                <Pagination.Item active>{page}</Pagination.Item>
                <Pagination.Next
                  disabled={page === data.meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                />
              </Pagination>
            </div>
          )}
        </Card.Body>
      </Card>

      <CampaignDrawer
        show={showDrawer}
        onHide={() => setShowDrawer(false)}
        campaign={selectedCampaign}
      />
    </div>
  );
}
