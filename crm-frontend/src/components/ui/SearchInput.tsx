import React from 'react';
import { cn } from '../../utils/cn';

interface SearchInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  containerClassName?: string;
}

export const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  ({ className, containerClassName, ...props }, ref) => {
    return (
      <div className={cn("input-group input-group-sm", containerClassName)}>
        <span className="input-group-text bg-light border-end-0 text-muted px-3">
          <i className="bi bi-search"></i>
        </span>
        <input
          ref={ref}
          type="text"
          className={cn(
            "form-control bg-light border-start-0 ps-0 shadow-none",
            className
          )}
          style={{ fontSize: '0.875rem' }}
          {...props}
        />
      </div>
    );
  }
);

SearchInput.displayName = 'SearchInput';
