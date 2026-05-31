import React from 'react';
import { cn } from '../../utils/cn';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  icon?: React.ReactNode;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'primary', size = 'md', icon, children, ...props }, ref) => {
    const baseStyles = 'btn d-inline-flex align-items-center justify-content-center gap-2 transition-all';
    
    const variants = {
      primary: 'btn-primary text-white border-0 shadow-sm',
      secondary: 'btn-light border text-dark',
      outline: 'btn-outline-secondary',
      ghost: 'btn-link text-secondary text-decoration-none',
      danger: 'btn-danger text-white border-0 shadow-sm',
    };

    const sizes = {
      sm: 'btn-sm px-3 py-1',
      md: 'px-4 py-2',
      lg: 'btn-lg px-4 py-2',
    };

    return (
      <button
        ref={ref}
        className={cn(baseStyles, variants[variant], sizes[size], className)}
        {...props}
      >
        {icon && <span className="d-flex align-items-center">{icon}</span>}
        {children}
      </button>
    );
  }
);

Button.displayName = 'Button';
