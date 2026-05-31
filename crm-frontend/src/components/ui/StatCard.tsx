
import { Card } from './Card';
import { cn } from '../../utils/cn';

interface StatCardProps {
  title: string;
  value?: string | number;
  trend?: string;
  isPositive?: boolean;
  trendUp?: boolean; // alias for isPositive
  icon?: string;
  comingSoon?: boolean;
  className?: string;
  compact?: boolean;
}

export function StatCard({ 
  title, 
  value, 
  trend, 
  isPositive,
  trendUp, 
  icon,
  comingSoon = false, 
  className,
  compact = false 
}: StatCardProps) {
  const positive = isPositive !== undefined ? isPositive : trendUp;
  return (
    <Card className={cn("transition-all h-100", comingSoon && "opacity-75 bg-light border", className)} noPadding>
      <div className={cn("d-flex flex-column h-100", compact ? "p-3" : "p-4")}>
        <div className="d-flex justify-content-between align-items-start mb-2">
          <div 
            className="text-muted-dark fw-medium text-uppercase text-truncate pe-2" 
            style={{ fontSize: compact ? '0.7rem' : '0.75rem', letterSpacing: '0.05em' }}
            title={title}
          >
            {title}
          </div>
          {comingSoon ? (
            <span className="badge bg-secondary bg-opacity-10 text-secondary border border-secondary border-opacity-25 rounded-pill px-2" style={{ fontSize: '0.65rem' }}>
              COMING SOON
            </span>
          ) : (
            trend && (
              <span className={cn(
                "badge rounded-pill fw-bold px-2", 
                positive ? "bg-success bg-opacity-10 text-success border border-success border-opacity-25" : "bg-danger bg-opacity-10 text-danger border border-danger border-opacity-25"
              )} style={{ fontSize: '0.7rem' }}>
                {icon && <i className={`bi ${icon} me-1`}></i>}
                {trend}
              </span>
            )
          )}
        </div>
        
        <div className="mt-auto">
          {comingSoon ? (
            <div className="d-flex align-items-center gap-2">
              <div className="spinner-grow spinner-grow-sm text-secondary opacity-25" role="status">
                <span className="visually-hidden">Loading...</span>
              </div>
              <span className="text-muted small fw-medium">Pending Feature</span>
            </div>
          ) : (
            <h3 className={cn("mb-0 fw-bold text-dark text-truncate", compact ? "fs-4" : "")}>
              {value}
            </h3>
          )}
        </div>
      </div>
    </Card>
  );
}
