import React from 'react';
import { cn } from '../../utils/cn';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: 'success' | 'warning' | 'danger' | 'info' | 'primary' | 'secondary' | 'neutral';
}

export function Badge({ className, variant = 'neutral', children, ...props }: BadgeProps) {
  const variants = {
    success: 'bg-success bg-opacity-10 text-success border border-success border-opacity-25',
    warning: 'bg-warning bg-opacity-10 text-warning border border-warning border-opacity-25',
    danger: 'bg-danger bg-opacity-10 text-danger border border-danger border-opacity-25',
    info: 'bg-info bg-opacity-10 text-info border border-info border-opacity-25',
    primary: 'bg-primary bg-opacity-10 text-primary border border-primary border-opacity-25',
    secondary: 'bg-secondary bg-opacity-10 text-secondary border border-secondary border-opacity-25',
    neutral: 'bg-light text-secondary border',
  };

  return (
    <span
      className={cn(
        'badge rounded-pill fw-medium px-2 py-1',
        variants[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
