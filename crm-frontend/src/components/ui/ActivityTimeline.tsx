
import { cn } from '../../utils/cn';
import { type RecentActivity } from '../../services/dashboard.service';

interface ActivityTimelineProps {
  activities: RecentActivity[];
  className?: string;
}

export function ActivityTimeline({ activities, className }: ActivityTimelineProps) {
  if (!activities || activities.length === 0) {
    return (
      <div className={cn("text-center py-4", className)}>
        <p className="text-muted small">No recent activity found.</p>
      </div>
    );
  }

  const getIcon = (type: RecentActivity['type']) => {
    switch (type) {
      case 'CREATED': return 'bi-plus-circle text-primary';
      case 'UPLOADED': return 'bi-cloud-upload text-info';
      case 'ASSIGNED': return 'bi-person-check text-warning';
      case 'STATUS_CHANGED': return 'bi-arrow-right-circle text-secondary';
      case 'FOLLOW_UP_SCHEDULED': return 'bi-calendar-event text-primary';
      case 'CONVERTED': return 'bi-check-circle-fill text-success';
      default: return 'bi-record-circle text-muted';
    }
  };

  return (
    <div className={cn("position-relative", className)}>
      <div className="position-absolute top-0 bottom-0 ms-3" style={{ width: '2px', background: '#E2E8F0', left: '7px' }}></div>
      
      <div className="d-flex flex-column gap-4 position-relative">
        {activities.map((activity) => (
          <div key={activity.id} className="d-flex align-items-start gap-3">
            <div className="bg-white rounded-circle position-relative z-1 d-flex align-items-center justify-content-center" style={{ width: '32px', height: '32px', border: '2px solid #fff', boxShadow: '0 0 0 1px #E2E8F0' }}>
              <i className={cn(getIcon(activity.type), "fs-6")}></i>
            </div>
            <div className="flex-grow-1 pt-1">
              <div className="d-flex justify-content-between align-items-start">
                <p className="mb-0 text-dark fw-medium" style={{ fontSize: '0.875rem' }}>{activity.description}</p>
                <span className="text-muted-dark small">{activity.timestamp}</span>
              </div>
              <p className="mb-0 text-muted small mt-1">by {activity.user}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
