import React from 'react';
import { cn } from '../../utils/cn';

interface EmptyStateProps {
  title: string;
  description?: string;
  icon?: string;
  action?: React.ReactNode;
  className?: string;
}

export function EmptyState({
  title,
  description,
  icon = 'bi-inbox',
  action,
  className,
}: EmptyStateProps) {
  return (
    <div className={cn("text-center py-5 px-4", className)}>
      <div className="d-inline-flex align-items-center justify-content-center bg-light rounded-circle mb-3" style={{ width: '64px', height: '64px' }}>
        <i className={cn("text-muted", icon)} style={{ fontSize: '28px' }}></i>
      </div>
      <h3 className="h5 fw-semibold text-dark mb-2">{title}</h3>
      {description && <p className="text-muted-dark mb-4" style={{ maxWidth: '400px', margin: '0 auto' }}>{description}</p>}
      {action && <div>{action}</div>}
    </div>
  );
}
