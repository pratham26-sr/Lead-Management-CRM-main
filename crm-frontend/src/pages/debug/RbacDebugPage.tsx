import { useAuth } from '../../contexts/AuthContext';
import { PageHeader } from '../../components/ui/PageHeader';
import { Card, CardHeader, CardTitle } from '../../components/ui/Card';

export function RbacDebugPage() {
  const { user, isAuthenticated } = useAuth();

  return (
    <div className="d-flex flex-column gap-4 pb-5">
      <PageHeader
        title="RBAC Debug & Audit"
        description="Internal tool for verifying Role-Based Access Control logic."
      />

      <div className="row g-4">
        {/* Auth State */}
        <div className="col-12 col-md-6">
          <Card className="h-100">
            <CardHeader className="border-bottom pb-3">
              <CardTitle>Current Auth State</CardTitle>
            </CardHeader>
            <div className="p-4 bg-light rounded-bottom h-100">
              <pre className="mb-0" style={{ fontSize: '0.85rem' }}>
                {JSON.stringify({ isAuthenticated, hasToken: !!localStorage.getItem('accessToken') }, null, 2)}
              </pre>
            </div>
          </Card>
        </div>

        {/* User Identity */}
        <div className="col-12 col-md-6">
          <Card className="h-100">
            <CardHeader className="border-bottom pb-3">
              <CardTitle>Current User Context</CardTitle>
            </CardHeader>
            <div className="p-4 bg-light rounded-bottom h-100">
              <pre className="mb-0" style={{ fontSize: '0.85rem' }}>
                {JSON.stringify(user, null, 2)}
              </pre>
            </div>
          </Card>
        </div>

        {/* Matrix Rules */}
        <div className="col-12">
          <Card>
            <CardHeader className="border-bottom pb-3">
              <CardTitle>Active RBAC Matrix (Simulated View)</CardTitle>
            </CardHeader>
            <div className="p-4">
              <div className="table-responsive">
                <table className="table table-bordered table-sm mb-0">
                  <thead className="table-light">
                    <tr>
                      <th>Module / Route</th>
                      <th>SUPER_ADMIN</th>
                      <th>ADMIN</th>
                      <th>SALES_USER</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="fw-medium">Dashboard (`/dashboard`)</td>
                      <td className="text-success text-center"><i className="bi bi-check-circle-fill"></i></td>
                      <td className="text-success text-center"><i className="bi bi-check-circle-fill"></i></td>
                      <td className="text-success text-center"><i className="bi bi-check-circle-fill"></i></td>
                    </tr>
                    <tr>
                      <td className="fw-medium">Leads (`/leads`)</td>
                      <td className="text-success text-center"><i className="bi bi-check-circle-fill"></i></td>
                      <td className="text-success text-center"><i className="bi bi-check-circle-fill"></i></td>
                      <td className="text-success text-center"><i className="bi bi-check-circle-fill"></i></td>
                    </tr>
                    <tr>
                      <td className="fw-medium">Campaigns (`/campaigns`)</td>
                      <td className="text-success text-center"><i className="bi bi-check-circle-fill"></i></td>
                      <td className="text-success text-center"><i className="bi bi-check-circle-fill"></i></td>
                      <td className="text-success text-center"><i className="bi bi-check-circle-fill"></i></td>
                    </tr>
                    <tr>
                      <td className="fw-medium">Lead Sources (`/lead-sources`)</td>
                      <td className="text-success text-center"><i className="bi bi-check-circle-fill"></i></td>
                      <td className="text-success text-center"><i className="bi bi-check-circle-fill"></i></td>
                      <td className="text-success text-center"><i className="bi bi-check-circle-fill"></i></td>
                    </tr>
                    <tr>
                      <td className="fw-medium">Users (`/users`)</td>
                      <td className="text-success text-center"><i className="bi bi-check-circle-fill"></i></td>
                      <td className="text-success text-center"><i className="bi bi-check-circle-fill"></i></td>
                      <td className="text-danger text-center"><i className="bi bi-x-circle-fill"></i> 403</td>
                    </tr>
                    <tr>
                      <td className="fw-medium">Audit Logs (`/audit-logs`)</td>
                      <td className="text-success text-center"><i className="bi bi-check-circle-fill"></i></td>
                      <td className="text-danger text-center"><i className="bi bi-x-circle-fill"></i> 403</td>
                      <td className="text-danger text-center"><i className="bi bi-x-circle-fill"></i> 403</td>
                    </tr>
                    <tr>
                      <td className="fw-medium">RBAC Debug (`/debug/rbac`)</td>
                      <td className="text-success text-center"><i className="bi bi-check-circle-fill"></i></td>
                      <td className="text-danger text-center"><i className="bi bi-x-circle-fill"></i> 403</td>
                      <td className="text-danger text-center"><i className="bi bi-x-circle-fill"></i> 403</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
