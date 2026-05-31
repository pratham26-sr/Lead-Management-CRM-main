import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '../../hooks/useNotifications';
import { EmptyState } from '../ui/EmptyState';
import { cn } from '../../utils/cn';

// Map notification type to a Bootstrap icon class and a badge colour
const TYPE_META: Record<string, { icon: string; colour: string; label: string }> = {
  LEAD_CREATED:        { icon: 'bi-person-plus',        colour: 'text-success',  label: 'Lead Created' },
  LEAD_ASSIGNED:       { icon: 'bi-person-check',       colour: 'text-primary',  label: 'Lead Assigned' },
  LEAD_STATUS_CHANGED: { icon: 'bi-arrow-repeat',       colour: 'text-info',     label: 'Status Changed' },
  ACTIVITY_ADDED:      { icon: 'bi-chat-dots',          colour: 'text-secondary',label: 'Activity Added' },
  FOLLOW_UP_MISSED:    { icon: 'bi-alarm',              colour: 'text-danger',   label: 'Follow-Up Missed' },
  LEAD_CONVERTED:      { icon: 'bi-trophy',             colour: 'text-warning',  label: 'Lead Converted' },
  LEAD_REASSIGNED:     { icon: 'bi-arrow-left-right',   colour: 'text-purple',   label: 'Lead Reassigned' },
  HIGH_PRIORITY_LEAD:  { icon: 'bi-exclamation-triangle', colour: 'text-danger', label: 'High Priority Lead' },
};

export function NotificationPanel() {
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [isOpen, setIsOpen] = useState(false);
  const navigate = useNavigate();

  const toggleDropdown = () => setIsOpen(!isOpen);

  const handleNotificationClick = (item: ReturnType<typeof useNotifications>['notifications'][number]) => {
    if (!item.isRead) {
      markAsRead(item.id);
    }
    if (item.linkType === 'LEAD' && item.linkId) {
      setIsOpen(false);
      navigate(`/leads/${item.linkId}`);
    }
  };

  return (
    <div className="position-relative">
      <button
        type="button"
        className="btn btn-light position-relative rounded-circle d-flex align-items-center justify-content-center shadow-sm border"
        style={{ width: '40px', height: '40px' }}
        onClick={toggleDropdown}
      >
        <i className="bi bi-bell text-dark fs-5"></i>
        {unreadCount > 0 && (
          <span 
            className="position-absolute translate-middle badge rounded-pill bg-danger border border-white"
            style={{ top: '8px', right: '-2px', padding: '0.35em 0.5em', fontSize: '0.65rem' }}
          >
            {unreadCount}
          </span>
        )}
      </button>

      {isOpen && (
        <>
          <div 
            className="position-fixed top-0 start-0 w-100 h-100" 
            style={{ zIndex: 999 }} 
            onClick={() => setIsOpen(false)}
          ></div>
          <div
            className="position-absolute end-0 mt-2 bg-white rounded shadow-lg border overflow-hidden"
            style={{ zIndex: 1000, width: '360px', right: 0 }}
          >
            {/* Header */}
            <div className="d-flex align-items-center justify-content-between p-3 border-bottom bg-light">
              <span className="fw-bold text-dark">Notifications</span>
              {unreadCount > 0 && (
                <button
                  type="button"
                  className="btn btn-link btn-sm text-decoration-none p-0 fw-semibold text-primary"
                  onClick={markAllAsRead}
                >
                  Mark all as read
                </button>
              )}
            </div>

            {/* List */}
            <div className="overflow-y-auto" style={{ maxHeight: '320px' }}>
              {notifications.length === 0 ? (
                <div className="p-4 text-center">
                  <EmptyState
                    title="No notifications yet"
                    description="You are all caught up!"
                    icon="bi-bell-slash"
                  />
                </div>
              ) : (
                <div className="list-group list-group-flush">
                  {notifications.map((item) => {
                    const meta = TYPE_META[item.type] ?? { icon: 'bi-bell', colour: 'text-secondary', label: item.type };
                    const isClickable = item.linkType === 'LEAD' && item.linkId;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        className={cn(
                          "list-group-item list-group-item-action p-3 text-start border-bottom-0",
                          !item.isRead && "bg-light bg-opacity-50 fw-medium",
                          isClickable && "cursor-pointer"
                        )}
                        onClick={() => handleNotificationClick(item)}
                        title={isClickable ? `Go to lead` : undefined}
                      >
                        <div className="d-flex align-items-start gap-2">
                          <span className={cn("fs-5 mt-1 flex-shrink-0", meta.colour)}>
                            <i className={`bi ${meta.icon}`}></i>
                          </span>
                          <div className="d-flex flex-column flex-grow-1 overflow-hidden">
                            <div className="d-flex align-items-center justify-content-between gap-1">
                              <span className={cn("small text-dark text-truncate", !item.isRead ? "fw-bold" : "fw-medium")}>
                                {item.title}
                              </span>
                              {!item.isRead && (
                                <span
                                  className="bg-primary rounded-circle flex-shrink-0"
                                  style={{ width: '8px', height: '8px', minWidth: '8px' }}
                                ></span>
                              )}
                            </div>
                            <span className="small text-muted mt-1">{item.message}</span>
                            <div className="d-flex align-items-center justify-content-between mt-2">
                              <span className="small text-muted" style={{ fontSize: '0.75rem' }}>
                                {new Date(item.createdAt).toLocaleString()}
                              </span>
                              <span className={cn("small fw-semibold", meta.colour)} style={{ fontSize: '0.7rem' }}>
                                {meta.label}
                              </span>
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
