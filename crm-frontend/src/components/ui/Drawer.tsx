import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../utils/cn';

interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
  position?: 'right' | 'left';
}

export function Drawer({
  isOpen,
  onClose,
  title,
  children,
  footer,
  size = 'md',
  position = 'right',
}: DrawerProps) {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const sizeClasses = {
    sm: 'style-drawer-sm',
    md: 'style-drawer-md',
    lg: 'style-drawer-lg',
  };

  const positionClasses = {
    right: 'end-0 border-start',
    left: 'start-0 border-end',
  };

  return createPortal(
    <>
      <div 
        className="modal-backdrop fade show" 
        style={{ zIndex: 1040 }}
        onClick={onClose}
      ></div>
      <div
        className={cn(
          "position-fixed top-0 h-100 bg-white shadow-lg d-flex flex-column transition-all duration-300",
          positionClasses[position],
          sizeClasses[size]
        )}
        style={{
          zIndex: 1050,
          width: size === 'sm' ? '380px' : size === 'md' ? '540px' : '720px',
          maxWidth: '100vw',
        }}
      >
        {/* Header */}
        <div className="d-flex align-items-center justify-content-between p-4 border-bottom bg-light">
          <h5 className="mb-0 fw-bold text-dark">{title}</h5>
          <button
            type="button"
            className="btn-close shadow-none"
            onClick={onClose}
            aria-label="Close"
          ></button>
        </div>

        {/* Content */}
        <div className="flex-grow-1 overflow-y-auto p-4">
          {children}
        </div>

        {/* Footer */}
        {footer && (
          <div className="p-4 border-top bg-light">
            {footer}
          </div>
        )}
      </div>
    </>,
    document.body
  );
}
