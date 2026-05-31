import { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { cn } from '../../utils/cn';
import { useAuth } from '../../contexts/AuthContext';
import type { User } from '../../services/auth.service';

interface NavItem {
  name: string;
  href: string;
  icon: string;
  roles?: User['role'][];
  comingSoon?: boolean;
}

const navigation: NavItem[] = [
  { name: 'Dashboard', href: '/dashboard', icon: 'bi-grid-1x2' },
  { name: 'Leads', href: '/leads', icon: 'bi-people' },
  { name: 'Tasks', href: '/tasks', icon: 'bi-check2-square' },
  { name: 'Campaigns', href: '/campaigns', icon: 'bi-megaphone' },
  { name: 'Reports', href: '/reports', icon: 'bi-bar-chart' },
  { name: 'Lead Sources', href: '/leads/sources', icon: 'bi-funnel', roles: ['SUPER_ADMIN', 'ADMIN'] },
  { name: 'Lead Stages', href: '/leads/stages', icon: 'bi-list-ol', roles: ['SUPER_ADMIN', 'ADMIN'] },
  { name: 'Users', href: '/users', icon: 'bi-person-badge', roles: ['SUPER_ADMIN', 'ADMIN'] },
  { name: 'Audit Logs', href: '/audit-logs', icon: 'bi-shield-check', roles: ['SUPER_ADMIN'] },
  { name: 'AI Call Scripts', href: '/ai-scripts', icon: 'bi-robot', comingSoon: true },
  { name: 'Qualification Qs', href: '/qualification-questions', icon: 'bi-question-circle', comingSoon: true },
];

export function Sidebar() {
  const { user } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const filteredNavigation = navigation.filter(
    (item) => !item.roles || (user && item.roles.includes(user.role))
  );

  const sidebarContent = (
    <aside className={cn('sidebar pb-3', mobileOpen ? 'sidebar--mobile-open' : '')}>
      <div className="d-flex align-items-center justify-content-between px-4" style={{ height: '64px' }}>
        <div className="d-flex align-items-center">
          <i className="bi bi-bullseye text-primary fs-4 me-2"></i>
          <span className="fw-bold fs-5 text-dark">NXT CRM</span>
        </div>
        {/* Close button visible on mobile */}
        <button
          className="btn btn-link text-muted p-0 d-md-none"
          onClick={() => setMobileOpen(false)}
          aria-label="Close menu"
        >
          <i className="bi bi-x-lg fs-5"></i>
        </button>
      </div>

      <div className="px-3 py-2 mt-2 flex-grow-1 overflow-auto">
        <div className="text-uppercase text-muted-dark fw-semibold mb-2 px-3" style={{ fontSize: '0.75rem', letterSpacing: '0.05em' }}>
          Overview
        </div>
        <nav className="nav flex-column gap-1">
          {filteredNavigation.map((item) => (
            <NavLink
              key={item.name}
              to={item.href}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                cn(
                  'nav-link px-3 py-2 rounded-2 d-flex align-items-center gap-3 text-decoration-none fw-medium transition-all',
                  isActive
                    ? 'bg-primary bg-opacity-10 text-primary'
                    : 'text-muted-dark hover-bg-light'
                )
              }
            >
              <i className={cn(item.icon, 'fs-5')}></i>
              {item.name}
              {item.comingSoon && (
                <span className="badge bg-warning text-dark ms-auto" style={{ fontSize: '0.6rem' }}>Soon</span>
              )}
            </NavLink>
          ))}
        </nav>
      </div>

      <div className="px-3 mt-auto">
        <NavLink
          to="/settings"
          onClick={() => setMobileOpen(false)}
          className={({ isActive }) =>
            cn(
              'nav-link px-3 py-2 rounded-2 d-flex align-items-center gap-3 text-decoration-none fw-medium transition-all',
              isActive
                ? 'bg-primary bg-opacity-10 text-primary'
                : 'text-muted-dark hover-bg-light'
            )
          }
        >
          <i className="bi bi-gear fs-5"></i>
          Settings
        </NavLink>
      </div>
    </aside>
  );

  return (
    <>
      {/* Hamburger button — only visible on small screens */}
      <button
        className="btn btn-outline-secondary d-md-none position-fixed top-0 start-0 m-2"
        style={{ zIndex: 1050 }}
        onClick={() => setMobileOpen(true)}
        aria-label="Open menu"
      >
        <i className="bi bi-list fs-5"></i>
      </button>

      {/* Overlay for mobile */}
      {mobileOpen && (
        <div
          className="d-md-none position-fixed top-0 start-0 w-100 h-100 bg-dark bg-opacity-50"
          style={{ zIndex: 1040 }}
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar: always visible on md+, toggled on mobile */}
      <div className={cn('d-none d-md-block', mobileOpen ? 'd-block' : '')}>
        {sidebarContent}
      </div>
      {mobileOpen && (
        <div className="d-md-none position-fixed top-0 start-0 h-100" style={{ zIndex: 1045, width: '260px' }}>
          {sidebarContent}
        </div>
      )}
    </>
  );
}
