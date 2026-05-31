import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { zodResolver } from '@hookform/resolvers/zod';
import { Modal } from '../ui/Modal';
import { Button } from '../ui/Button';
import { LeadService, type CreateLeadParams } from '../../services/lead.service';

const createLeadSchema = z.object({
  leadName: z.string().min(1, 'Lead Name is required').max(200).trim(),
  mobileNumber: z.string().min(1, 'Mobile Number is required').max(20).trim(),
  companyName: z.string().max(200).trim().optional(),
  email: z.string().email('Invalid email format').optional().or(z.literal('')),
  priority: z.enum(['LOW', 'MEDIUM', 'HIGH']),
});

type CreateLeadFormData = z.infer<typeof createLeadSchema>;

interface LeadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

export function LeadModal({ isOpen, onClose, onSuccess }: LeadModalProps) {
  const [error, setError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<CreateLeadFormData>({
    resolver: zodResolver(createLeadSchema),
    defaultValues: {
      priority: 'MEDIUM',
    }
  });

  const onSubmit = async (data: CreateLeadFormData) => {
    try {
      setError(null);
      // Clean up empty email to undefined
      const payload: CreateLeadParams = {
        ...data,
        email: data.email || undefined,
        companyName: data.companyName || undefined,
      };
      
      await LeadService.create(payload);
      
      reset();
      if (onSuccess) {
        onSuccess();
      }
      onClose();
    } catch (err: any) {
      console.error('Failed to create lead', err);
      setError(err.response?.data?.message || 'Failed to create lead. Please try again.');
    }
  };

  const handleClose = () => {
    reset();
    setError(null);
    onClose();
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={handleClose}
      title="Create New Lead"
      size="lg"
      footer={
        <>
          <Button variant="outline" onClick={handleClose}>Cancel</Button>
          <Button 
            variant="primary" 
            onClick={handleSubmit(onSubmit)} 
            disabled={isSubmitting}
          >
            {isSubmitting ? 'Creating...' : 'Create Lead'}
          </Button>
        </>
      }
    >
      <form onSubmit={handleSubmit(onSubmit)} className="row g-3">
        {error && (
          <div className="col-12">
            <div className="alert alert-danger py-2">{error}</div>
          </div>
        )}
        
        <div className="col-md-6">
          <label className="form-label fw-medium text-dark">Lead Name <span className="text-danger">*</span></label>
          <input 
            type="text" 
            className={`form-control ${errors.leadName ? 'is-invalid' : ''}`}
            placeholder="John Doe"
            {...register('leadName')}
          />
          {errors.leadName && <div className="invalid-feedback">{errors.leadName.message}</div>}
        </div>
        
        <div className="col-md-6">
          <label className="form-label fw-medium text-dark">Mobile Number <span className="text-danger">*</span></label>
          <input 
            type="text" 
            className={`form-control ${errors.mobileNumber ? 'is-invalid' : ''}`}
            placeholder="+1 234 567 8900"
            {...register('mobileNumber')}
          />
          {errors.mobileNumber && <div className="invalid-feedback">{errors.mobileNumber.message}</div>}
        </div>
        
        <div className="col-md-6">
          <label className="form-label fw-medium text-dark">Company Name</label>
          <input 
            type="text" 
            className={`form-control ${errors.companyName ? 'is-invalid' : ''}`}
            placeholder="Acme Corp"
            {...register('companyName')}
          />
          {errors.companyName && <div className="invalid-feedback">{errors.companyName.message}</div>}
        </div>
        
        <div className="col-md-6">
          <label className="form-label fw-medium text-dark">Email Address</label>
          <input 
            type="email" 
            className={`form-control ${errors.email ? 'is-invalid' : ''}`}
            placeholder="john@example.com"
            {...register('email')}
          />
          {errors.email && <div className="invalid-feedback">{errors.email.message}</div>}
        </div>
        
        <div className="col-md-12">
          <label className="form-label fw-medium text-dark">Priority</label>
          <select 
            className={`form-select ${errors.priority ? 'is-invalid' : ''}`}
            {...register('priority')}
          >
            <option value="LOW">Low</option>
            <option value="MEDIUM">Medium</option>
            <option value="HIGH">High</option>
          </select>
          {errors.priority && <div className="invalid-feedback">{errors.priority.message}</div>}
        </div>
      </form>
    </Modal>
  );
}
