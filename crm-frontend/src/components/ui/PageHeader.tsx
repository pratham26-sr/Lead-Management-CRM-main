import React from 'react';
import { cn } from '../../utils/cn';

interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  className?: string;
  subtitle?: string;
  breadcrumbs?: any;
}

export function PageHeader({ title, description, subtitle, actions, className }: PageHeaderProps) {
  const desc = description || subtitle;
  return (
    <div className={cn("d-flex justify-content-between align-items-center mb-4", className)}>
      <div>
        <h1 className="h3 mb-1 fw-bold text-dark">{title}</h1>
        {desc && <p className="text-muted-dark mb-0">{desc}</p>}
      </div>
      {actions && (
        <div className="d-flex gap-2">
          {actions}
        </div>
      )}
    </div>
  );
}
