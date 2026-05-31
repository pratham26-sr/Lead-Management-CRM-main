import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '../../utils/cn';


interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export function Modal({ isOpen, onClose, title, children, footer, size = 'md' }: ModalProps) {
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
    sm: 'modal-sm',
    md: '',
    lg: 'modal-lg',
    xl: 'modal-xl',
  };

  return createPortal(
    <>
      <div className="modal-backdrop fade show" style={{ zIndex: 1040 }}></div>
      <div 
        className="modal fade show d-block" 
        tabIndex={-1} 
        style={{ zIndex: 1050 }}
        onClick={onClose}
      >
        <div 
          className={cn("modal-dialog modal-dialog-centered", sizeClasses[size])}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="modal-content border-0 shadow-lg">
            <div className="modal-header border-bottom-0 pt-4 pb-3 px-4">
              <h5 className="modal-title fw-bold text-dark">{title}</h5>
              <button 
                type="button" 
                className="btn-close shadow-none" 
                onClick={onClose}
                aria-label="Close"
              ></button>
            </div>
            <div className="modal-body px-4 py-3">
              {children}
            </div>
            {footer && (
              <div className="modal-footer border-top-0 px-4 pb-4 pt-3">
                {footer}
              </div>
            )}
          </div>
        </div>
      </div>
    </>,
    document.body
  );
}
