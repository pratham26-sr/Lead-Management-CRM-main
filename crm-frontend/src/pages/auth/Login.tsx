import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { authService } from '../../services/auth.service';
import { Button } from '../../components/ui/Button';

export const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  
  const { login } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const response = await authService.login({ email, password });
      login(response.data.accessToken, response.data.user);
      navigate('/');
    } catch (err: any) {
      if (!err.response) {
        setError('Unable to connect to the server. Please check your connection or wait for the server to start.');
      } else {
        setError(err.response?.data?.message || 'Invalid email or password');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="d-flex align-items-center justify-content-center vh-100 bg-light">
      <div className="card shadow-sm" style={{ width: '100%', maxWidth: '400px' }}>
        <div className="card-body p-5">
          <h2 className="text-center mb-4 text-primary fw-bold">CRM Login</h2>
          
          {error && (
            <div className="alert alert-danger p-2 text-center small mb-4" role="alert">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit}>
            <div className="mb-3">
              <label className="form-label text-muted small fw-bold">Email address</label>
              <input
                type="email"
                className="form-control"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                placeholder="admin@crm.com"
                disabled={isLoading}
              />
            </div>
            <div className="mb-4">
              <label className="form-label text-muted small fw-bold">Password</label>
              <input
                type="password"
                className="form-control"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="••••••••"
                disabled={isLoading}
              />
            </div>
            
            <Button
              type="submit"
              variant="primary"
              className="w-100 py-2"
              disabled={isLoading}
            >
              {isLoading ? (
                <>
                  <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
                  Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </Button>
          </form>
          
          <div className="mt-4 text-center text-muted small">
            <p className="mb-2 fw-bold border-bottom pb-1">Demo Credentials</p>
            <div className="d-flex flex-column gap-1 text-start d-inline-block m-auto">
              <div><span className="badge bg-danger me-2" style={{width: '90px'}}>Super Admin</span> <code>superadmin@crm.com</code> / <code>SuperAdmin@123</code></div>
              <div><span className="badge bg-warning text-dark me-2" style={{width: '90px'}}>Admin</span> <code>admin@crm.com</code> / <code>Admin@123</code></div>
              <div><span className="badge bg-info text-dark me-2" style={{width: '90px'}}>Sales</span> <code>sales@crm.com</code> / <code>Sales@123</code></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
