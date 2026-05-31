import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Card,
  Table,
  Button,
  Form,
  InputGroup,
  Spinner,
  Pagination,
  Badge,
  Row,
  Col,
} from 'react-bootstrap';
import toast from 'react-hot-toast';
import { PageHeader } from '../components/ui/PageHeader';
import { auditService, type AuditLog } from '../services/audit.service';

// Common action types — extended list; backend may return others that still render fine
const ACTION_TYPES = [
  'CREATE',
  'UPDATE',
  'DELETE',
  'LOGIN',
  'LOGOUT',
  'EXPORT',
  'IMPORT',
  'STATUS_CHANGE',
  'ASSIGNMENT',
  'PASSWORD_RESET',
];

const actionBadgeVariant: Record<string, string> = {
  CREATE: 'success',
  UPDATE: 'primary',
  DELETE: 'danger',
  LOGIN: 'info',
  LOGOUT: 'secondary',
  EXPORT: 'warning',
  IMPORT: 'warning',
  STATUS_CHANGE: 'warning',
  ASSIGNMENT: 'info',
  PASSWORD_RESET: 'danger',
};

function getBadgeVariant(action: string): string {
  const key = action?.toUpperCase();
  return actionBadgeVariant[key] ?? 'secondary';
}

function exportCSV(logs: AuditLog[], filename: string) {
  if (!logs.length) {
    toast.error('No data to export');
    return;
  }
  const headers = ['Date/Time', 'User', 'Email', 'Action', 'Resource Type', 'Resource ID', 'IP Address'];
  const rows = logs.map((log) => [
    new Date(log.createdAt).toLocaleString(),
    log.userName ?? '',
    log.userEmail ?? '',
    log.action,
    log.resourceType ?? '',
    log.resourceId ?? '',
    log.ipAddress ?? '',
  ].map((v) => JSON.stringify(v)).join(','));

  const blob = new Blob([[headers.join(','), ...rows].join('\n')], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = filename;
  a.click();
  URL.revokeObjectURL(a.href);
}

export default function AuditLogs() {
  const [page, setPage] = useState(1);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [search, setSearch] = useState('');

  // Applied filters — only applied when user clicks "Apply"
  const [appliedFilters, setAppliedFilters] = useState({
    startDate: '',
    endDate: '',
    action: '',
    search: '',
  });

  const { data, isLoading, isError } = useQuery({
    queryKey: ['audit-logs', { page, ...appliedFilters }],
    queryFn: () =>
      auditService.getAuditLogs({
        page,
        limit: 20,
        startDate: appliedFilters.startDate || undefined,
        endDate: appliedFilters.endDate || undefined,
        action: appliedFilters.action || undefined,
      }),
    placeholderData: (prev) => prev,
  });

  // For CSV export we re-fetch all filtered data (first 500 rows) without pagination
  const [exporting, setExporting] = useState(false);

  const handleApplyFilters = () => {
    setAppliedFilters({
      startDate,
      endDate,
      action: actionFilter,
      search,
    });
    setPage(1);
  };

  const handleClearFilters = () => {
    setStartDate('');
    setEndDate('');
    setActionFilter('');
    setSearch('');
    setAppliedFilters({ startDate: '', endDate: '', action: '', search: '' });
    setPage(1);
  };

  const handleExportCSV = async () => {
    setExporting(true);
    try {
      const res = await auditService.getAuditLogs({
        page: 1,
        limit: 500,
        startDate: appliedFilters.startDate || undefined,
        endDate: appliedFilters.endDate || undefined,
        action: appliedFilters.action || undefined,
      });
      exportCSV(res.data, `audit-logs-${new Date().toISOString().slice(0, 10)}.csv`);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to export audit logs');
    } finally {
      setExporting(false);
    }
  };

  if (isError) {
    toast.error('Failed to load audit logs');
  }

  return (
    <div className="container-fluid py-4">
      <PageHeader
        title="Audit Logs"
        description="Track all system actions and user activity across the platform"
        actions={
          <Button
            variant="outline-secondary"
            className="d-flex align-items-center gap-2"
            onClick={handleExportCSV}
            disabled={exporting || isLoading}
          >
            {exporting ? (
              <Spinner animation="border" size="sm" />
            ) : (
              <i className="bi bi-download"></i>
            )}
            Export CSV
          </Button>
        }
      />

      {/* Filter Card */}
      <Card className="border-0 shadow-sm mb-4">
        <Card.Body>
          <Row className="g-3 align-items-end">
            <Col xs={12} md={3}>
              <Form.Label className="fw-semibold small text-muted text-uppercase mb-1">
                Search User / Email
              </Form.Label>
              <InputGroup>
                <InputGroup.Text className="bg-light border-end-0">
                  <i className="bi bi-search text-muted"></i>
                </InputGroup.Text>
                <Form.Control
                  type="text"
                  placeholder="Name or email..."
                  className="bg-light border-start-0"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleApplyFilters()}
                />
              </InputGroup>
            </Col>

            <Col xs={6} md={2}>
              <Form.Label className="fw-semibold small text-muted text-uppercase mb-1">
                Start Date
              </Form.Label>
              <Form.Control
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
              />
            </Col>

            <Col xs={6} md={2}>
              <Form.Label className="fw-semibold small text-muted text-uppercase mb-1">
                End Date
              </Form.Label>
              <Form.Control
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
              />
            </Col>

            <Col xs={12} md={2}>
              <Form.Label className="fw-semibold small text-muted text-uppercase mb-1">
                Action Type
              </Form.Label>
              <Form.Select
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
              >
                <option value="">All Actions</option>
                {ACTION_TYPES.map((a) => (
                  <option key={a} value={a}>{a}</option>
                ))}
              </Form.Select>
            </Col>

            <Col xs="auto" className="d-flex gap-2">
              <Button variant="primary" onClick={handleApplyFilters}>
                <i className="bi bi-funnel me-1"></i> Apply
              </Button>
              <Button variant="outline-secondary" onClick={handleClearFilters}>
                Clear
              </Button>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {/* Table Card */}
      <Card className="border-0 shadow-sm">
        <Card.Body className="p-0">
          <div className="table-responsive">
            <Table hover className="align-middle mb-0">
              <thead className="bg-light">
                <tr>
                  <th className="ps-4 py-3">Date / Time</th>
                  <th className="py-3">User</th>
                  <th className="py-3">Action</th>
                  <th className="py-3">Resource Type</th>
                  <th className="py-3">Resource ID</th>
                  <th className="py-3 pe-4">IP Address</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={6} className="text-center py-5">
                      <Spinner animation="border" variant="primary" />
                    </td>
                  </tr>
                ) : !data?.data || data.data.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-5 text-muted">
                      <i className="bi bi-journal-text fs-3 d-block mb-2"></i>
                      No audit log entries found
                    </td>
                  </tr>
                ) : (
                  data.data.map((log) => (
                    <tr key={log.id}>
                      <td className="ps-4 py-3">
                        <span className="fw-medium text-dark">
                          {new Date(log.createdAt).toLocaleDateString()}
                        </span>
                        <span className="small text-muted d-block">
                          {new Date(log.createdAt).toLocaleTimeString()}
                        </span>
                      </td>
                      <td className="py-3">
                        {log.userName ? (
                          <>
                            <span className="fw-medium text-dark">{log.userName}</span>
                            <span className="small text-muted d-block">{log.userEmail}</span>
                          </>
                        ) : (
                          <span className="text-muted">System</span>
                        )}
                      </td>
                      <td className="py-3">
                        <Badge
                          bg={getBadgeVariant(log.action)}
                          className="px-2 py-1 rounded-pill fw-normal text-uppercase"
                        >
                          {log.action}
                        </Badge>
                      </td>
                      <td className="py-3">
                        <span className="text-muted">
                          {log.resourceType || '—'}
                        </span>
                      </td>
                      <td className="py-3">
                        {log.resourceId ? (
                          <code className="small text-muted bg-light px-2 py-1 rounded">
                            {log.resourceId.length > 12
                              ? `${log.resourceId.slice(0, 8)}...`
                              : log.resourceId}
                          </code>
                        ) : (
                          <span className="text-muted">—</span>
                        )}
                      </td>
                      <td className="py-3 pe-4">
                        <span className="text-muted small font-monospace">
                          {log.ipAddress || '—'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </Table>
          </div>

          {/* Pagination */}
          {data?.meta && data.meta.totalPages > 1 && (
            <div className="d-flex justify-content-between align-items-center px-4 py-3 border-top">
              <span className="text-muted small">
                Showing {((page - 1) * data.meta.limit) + 1} to{' '}
                {Math.min(page * data.meta.limit, data.meta.total)} of{' '}
                {data.meta.total.toLocaleString()} entries
              </span>
              <Pagination className="mb-0">
                <Pagination.First
                  disabled={page === 1}
                  onClick={() => setPage(1)}
                />
                <Pagination.Prev
                  disabled={page === 1}
                  onClick={() => setPage((p) => p - 1)}
                />
                {Array.from({ length: data.meta.totalPages }, (_, i) => i + 1)
                  .filter((p) => p === 1 || p === data.meta.totalPages || Math.abs(p - page) <= 1)
                  .reduce<(number | 'ellipsis')[]>((acc, p, idx, arr) => {
                    if (idx > 0 && (p as number) - (arr[idx - 1] as number) > 1) acc.push('ellipsis');
                    acc.push(p);
                    return acc;
                  }, [])
                  .map((p, idx) =>
                    p === 'ellipsis' ? (
                      <Pagination.Ellipsis key={`e-${idx}`} disabled />
                    ) : (
                      <Pagination.Item
                        key={p}
                        active={p === page}
                        onClick={() => setPage(p as number)}
                      >
                        {p}
                      </Pagination.Item>
                    )
                  )}
                <Pagination.Next
                  disabled={page === data.meta.totalPages}
                  onClick={() => setPage((p) => p + 1)}
                />
                <Pagination.Last
                  disabled={page === data.meta.totalPages}
                  onClick={() => setPage(data.meta.totalPages)}
                />
              </Pagination>
            </div>
          )}
        </Card.Body>
      </Card>
    </div>
  );
}
