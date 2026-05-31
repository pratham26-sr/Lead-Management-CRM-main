import toast from 'react-hot-toast';
import { SearchInput } from '../ui/SearchInput';
import { useAuth } from '../../contexts/AuthContext';
import { NotificationPanel } from './NotificationPanel';

export function Header() {
  const { user, logout } = useAuth();

  const initials = user
    ? `${user.firstName.charAt(0)}${user.lastName.charAt(0)}`.toUpperCase()
    : '??';

  return (
    <header className="top-header w-100 justify-content-between">
      <div className="d-flex align-items-center" style={{ maxWidth: '400px', flex: 1 }}>
        <SearchInput placeholder="Search leads, contacts, or tasks..." />
      </div>

      <div className="d-flex align-items-center gap-3">
        <NotificationPanel />

        <div className="dropdown">
          <button
            className="btn btn-link text-decoration-none text-dark p-0 d-flex align-items-center gap-2"
            type="button"
            data-bs-toggle="dropdown"
            aria-expanded="false"
          >
            <div
              className="bg-primary text-white rounded-circle d-flex align-items-center justify-content-center"
              style={{ width: '32px', height: '32px', fontSize: '0.875rem', fontWeight: 600 }}
            >
              {initials}
            </div>
          </button>
          <ul className="dropdown-menu dropdown-menu-end shadow-sm border-0 mt-2">
            <li>
              <button
                className="dropdown-item"
                onClick={() => toast('Profile page coming soon', { icon: '🚧' })}
              >
                <i className="bi bi-person me-2"></i> Profile
              </button>
            </li>
            <li>
              <button
                className="dropdown-item"
                onClick={() => toast('Preferences page coming soon', { icon: '🚧' })}
              >
                <i className="bi bi-gear me-2"></i> Preferences
              </button>
            </li>
            <li>
              <button className="dropdown-item text-danger" onClick={logout}>
                <i className="bi bi-box-arrow-right me-2"></i> Logout
              </button>
            </li>
          </ul>
        </div>
      </div>
    </header>
  );
}
