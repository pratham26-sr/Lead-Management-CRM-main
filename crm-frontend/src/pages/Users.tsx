import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Card,
  Table,
  Button,
  Badge,
  Form,
  InputGroup,
  Spinner,
  Pagination,
  Modal,
} from 'react-bootstrap';
import toast from 'react-hot-toast';
import { PageHeader } from '../components/ui/PageHeader';
import { usersService, type UserRecord, type CreateUserDto, type UpdateUserDto } from '../services/users.service';

const ROLES = ['SUPER_ADMIN', 'ADMIN', 'SALES_USER'] as const;

const roleBadgeVariant: Record<string, string> = {
  SUPER_ADMIN: 'danger',
  ADMIN: 'warning',
  SALES_USER: 'info',
};

const roleLabel: Record<string, string> = {
  SUPER_ADMIN: 'Super Admin',
  ADMIN: 'Admin',
  SALES_USER: 'Sales User',
};

interface UserFormState {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  role: 'SUPER_ADMIN' | 'ADMIN' | 'SALES_USER';
  department: string;
}

const emptyForm = (): UserFormState => ({
  firstName: '',
  lastName: '',
  email: '',
  password: '',
  role: 'SALES_USER',
  department: '',
});

function userToForm(user: UserRecord): UserFormState {
  return {
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    password: '',
    role: user.role,
    department: user.department ?? '',
  };
}

export default function Users() {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<UserRecord | null>(null);
  const [form, setForm] = useState<UserFormState>(emptyForm());
  const [submitting, setSubmitting] = useState(false);

  const { data, isLoading } = useQuery({
    queryKey: ['users', { page, search, role: roleFilter }],
    queryFn: () =>
      usersService.getUsers({
        page,
        limit: 10,
        search: search || undefined,
        role: roleFilter || undefined,
      }),
    placeholderData: (prev) => prev,
  });

  const createMutation = useMutation({
    mutationFn: (dto: CreateUserDto) => usersService.createUser(dto),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('User created successfully');
      setShowModal(false);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to create user');
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, data }: { id: string; data: UpdateUserDto }) =>
      usersService.updateUser(id, data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success('User updated successfully');
      setShowModal(false);
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to update user');
    },
  });

  const toggleStatusMutation = useMutation({
    mutationFn: ({ id, isActive }: { id: string; isActive: boolean }) =>
      usersService.toggleUserStatus(id, isActive),
    onSuccess: (_, { isActive }) => {
      queryClient.invalidateQueries({ queryKey: ['users'] });
      toast.success(isActive ? 'User activated' : 'User deactivated');
    },
    onError: (err: any) => {
      toast.error(err?.response?.data?.message || 'Failed to update user status');
    },
  });

  const handleOpenCreate = () => {
    setEditingUser(null);
    setForm(emptyForm());
    setShowModal(true);
  };

  const handleOpenEdit = (user: UserRecord) => {
    setEditingUser(user);
    setForm(userToForm(user));
    setShowModal(true);
  };

  const handleToggleStatus = (user: UserRecord) => {
    const action = user.isActive ? 'deactivate' : 'activate';
    if (!window.confirm(`Are you sure you want to ${action} ${user.firstName} ${user.lastName}?`)) return;
    toggleStatusMutation.mutate({ id: user.id, isActive: !user.isActive });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      if (editingUser) {
        const dto: UpdateUserDto = {
          firstName: form.firstName,
          lastName: form.lastName,
          email: form.email,
          role: form.role,
          department: form.department || undefined,
        };
        await updateMutation.mutateAsync({ id: editingUser.id, data: dto });
      } else {
        const dto: CreateUserDto = {
          firstName: form.firstName,
          lastName: form.lastName,
          email: form.email,
          password: form.password,
          role: form.role,
          department: form.department || undefined,
        };
        await createMutation.mutateAsync(dto);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleFormChange = (field: keyof UserFormState, value: string) => {
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className="container-fluid py-4">
      <PageHeader
        title="User Management"
        description="Manage team members, roles, and account access"
        actions={
          <Button variant="primary" onClick={handleOpenCreate} className="d-flex align-items-center gap-2">
            <i className="bi bi-person-plus-fill"></i> Add User
          </Button>
        }
      />

      <Card className="border-0 shadow-sm">
        <Card.Body>
          {/* Filters */}
          <div className="d-flex gap-3 mb-4 flex-wrap">
            <InputGroup style={{ maxWidth: '300px' }}>
              <InputGroup.Text className="bg-light border-end-0">
                <i className="bi bi-search text-muted"></i>
              </InputGroup.Text>
              <Form.Control
                type="text"
                placeholder="Search by name or email..."
                className="bg-light border-start-0"
                value={search}
                onChange={(e) => { setSearch(e.target.value); setPage(1); }}
              />
            </InputGroup>

            <Form.Select
              style={{ maxWidth: '200px' }}
              value={roleFilter}
              onChange={(e) => { setRoleFilter(e.target.value); setPage(1); }}
            >
              <option value="">All Roles</option>
              {ROLES.map((r) => (
                <option key={r} value={r}>{roleLabel[r]}</option>
              ))}
            </Form.Select>
          </div>

          {/* Table */}
          <div className="table-responsive">
            <Table hover className="align-middle">
              <thead className="bg-light">
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Department</th>
                  <th>Status</th>
                  <th>Created At</th>
                  <th className="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                {isLoading ? (
                  <tr>
                    <td colSpan={7} className="text-center py-5">
                      <Spinner animation="border" variant="primary" />
                    </td>
                  </tr>
                ) : !data?.data || data.data.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-5 text-muted">
                      <i className="bi bi-people fs-3 d-block mb-2"></i>
                      No users found
                    </td>
                  </tr>
                ) : (
                  data.data.map((user) => (
                    <tr key={user.id}>
                      <td className="fw-medium">
                        {user.firstName} {user.lastName}
                      </td>
                      <td className="text-muted">{user.email}</td>
                      <td>
                        <Badge
                          bg={roleBadgeVariant[user.role] ?? 'secondary'}
                          className="px-2 py-1 rounded-pill fw-normal"
                        >
                          {roleLabel[user.role] ?? user.role}
                        </Badge>
                      </td>
                      <td className="text-muted">{user.department || '—'}</td>
                      <td>
                        <Badge
                          bg={user.isActive ? 'success' : 'secondary'}
                          className="px-2 py-1 rounded-pill fw-normal"
                        >
                          {user.isActive ? 'Active' : 'Inactive'}
                        </Badge>
                      </td>
                      <td className="text-muted">
                        {new Date(user.createdAt).toLocaleDateString()}
                      </td>
                      <td className="text-end">
                        <div className="d-flex justify-content-end gap-2">
                          <Button
                            variant="outline-secondary"
                            size="sm"
                            onClick={() => handleOpenEdit(user)}
                            title="Edit user"
                          >
                            <i className="bi bi-pencil"></i>
                          </Button>
                          <Button
                            variant={user.isActive ? 'outline-danger' : 'outline-success'}
                            size="sm"
                            onClick={() => handleToggleStatus(user)}
                            disabled={toggleStatusMutation.isPending}
                            title={user.isActive ? 'Deactivate user' : 'Activate user'}
                          >
                            <i className={`bi ${user.isActive ? 'bi-person-slash' : 'bi-person-check'}`}></i>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </Table>
          </div>

          {/* Pagination */}
          {data?.meta && data.meta.totalPages > 1 && (
            <div className="d-flex justify-content-between align-items-center mt-4">
              <span className="text-muted small">
                Showing {((page - 1) * data.meta.limit) + 1} to{' '}
                {Math.min(page * data.meta.limit, data.meta.total)} of {data.meta.total} users
              </span>
              <Pagination className="mb-0">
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
              </Pagination>
            </div>
          )}
        </Card.Body>
      </Card>

      {/* Add / Edit User Modal */}
      <Modal show={showModal} onHide={() => setShowModal(false)} centered size="lg">
        <Modal.Header closeButton className="border-bottom-0 pt-4 px-4">
          <Modal.Title className="fw-bold">
            {editingUser ? 'Edit User' : 'Add New User'}
          </Modal.Title>
        </Modal.Header>
        <Form onSubmit={handleSubmit}>
          <Modal.Body className="px-4 py-3">
            <div className="row g-3">
              <div className="col-md-6">
                <Form.Group>
                  <Form.Label className="fw-semibold small text-muted text-uppercase">First Name</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="First name"
                    required
                    value={form.firstName}
                    onChange={(e) => handleFormChange('firstName', e.target.value)}
                  />
                </Form.Group>
              </div>
              <div className="col-md-6">
                <Form.Group>
                  <Form.Label className="fw-semibold small text-muted text-uppercase">Last Name</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="Last name"
                    required
                    value={form.lastName}
                    onChange={(e) => handleFormChange('lastName', e.target.value)}
                  />
                </Form.Group>
              </div>
              <div className="col-md-6">
                <Form.Group>
                  <Form.Label className="fw-semibold small text-muted text-uppercase">Email Address</Form.Label>
                  <Form.Control
                    type="email"
                    placeholder="user@example.com"
                    required
                    value={form.email}
                    onChange={(e) => handleFormChange('email', e.target.value)}
                  />
                </Form.Group>
              </div>
              {!editingUser && (
                <div className="col-md-6">
                  <Form.Group>
                    <Form.Label className="fw-semibold small text-muted text-uppercase">Password</Form.Label>
                    <Form.Control
                      type="password"
                      placeholder="Minimum 8 characters"
                      required={!editingUser}
                      minLength={8}
                      value={form.password}
                      onChange={(e) => handleFormChange('password', e.target.value)}
                    />
                  </Form.Group>
                </div>
              )}
              <div className="col-md-6">
                <Form.Group>
                  <Form.Label className="fw-semibold small text-muted text-uppercase">Role</Form.Label>
                  <Form.Select
                    required
                    value={form.role}
                    onChange={(e) => handleFormChange('role', e.target.value)}
                  >
                    {ROLES.map((r) => (
                      <option key={r} value={r}>{roleLabel[r]}</option>
                    ))}
                  </Form.Select>
                </Form.Group>
              </div>
              <div className="col-md-6">
                <Form.Group>
                  <Form.Label className="fw-semibold small text-muted text-uppercase">Department</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="e.g. Sales, Marketing"
                    value={form.department}
                    onChange={(e) => handleFormChange('department', e.target.value)}
                  />
                </Form.Group>
              </div>
            </div>
          </Modal.Body>
          <Modal.Footer className="border-top-0 px-4 pb-4">
            <Button variant="light" onClick={() => setShowModal(false)} disabled={submitting}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={submitting}>
              {submitting ? (
                <>
                  <Spinner animation="border" size="sm" className="me-2" />
                  {editingUser ? 'Saving...' : 'Creating...'}
                </>
              ) : (
                editingUser ? 'Save Changes' : 'Create User'
              )}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </div>
  );
}
