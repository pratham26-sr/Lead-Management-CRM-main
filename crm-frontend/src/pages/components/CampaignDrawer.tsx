import { useEffect } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Offcanvas, Form, Button, Spinner } from 'react-bootstrap';
import { campaignService, type Campaign } from '../../services/campaign.service';
import { AxiosError } from 'axios';

const campaignSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(200, 'Name is too long'),
  description: z.string().optional(),
});

type CampaignFormData = z.infer<typeof campaignSchema>;

interface CampaignDrawerProps {
  show: boolean;
  onHide: () => void;
  campaign?: Campaign | null;
}

export function CampaignDrawer({ show, onHide, campaign }: CampaignDrawerProps) {
  const queryClient = useQueryClient();
  const isEditing = !!campaign;

  const {
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CampaignFormData>({
    resolver: zodResolver(campaignSchema),
    defaultValues: {
      name: '',
      description: '',
    },
  });

  useEffect(() => {
    if (show && campaign) {
      reset({
        name: campaign.name,
        description: campaign.description || '',
      });
    } else if (show && !campaign) {
      reset({
        name: '',
        description: '',
      });
    }
  }, [show, campaign, reset]);

  const mutation = useMutation({
    mutationFn: async (data: CampaignFormData) => {
      if (isEditing) {
        return campaignService.updateCampaign(campaign.id, data);
      }
      return campaignService.createCampaign(data);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['campaigns'] });
      onHide();
    },
    onError: (error: AxiosError<{ message: string }>) => {
      alert(error.response?.data?.message || 'An error occurred');
    },
  });

  const onSubmit = (data: CampaignFormData) => {
    mutation.mutate(data);
  };

  return (
    <Offcanvas show={show} onHide={onHide} placement="end" style={{ width: '400px' }}>
      <Offcanvas.Header closeButton className="border-bottom">
        <Offcanvas.Title className="fw-semibold">
          {isEditing ? 'Edit Campaign' : 'Create Campaign'}
        </Offcanvas.Title>
      </Offcanvas.Header>
      <Offcanvas.Body>
        <Form onSubmit={handleSubmit(onSubmit)} className="d-flex flex-column h-100">
          <div className="flex-grow-1">
            <Form.Group className="mb-4">
              <Form.Label className="fw-medium">Campaign Name *</Form.Label>
              <Controller
                name="name"
                control={control}
                render={({ field }) => (
                  <Form.Control
                    {...field}
                    type="text"
                    placeholder="Enter campaign name"
                    isInvalid={!!errors.name}
                  />
                )}
              />
              <Form.Control.Feedback type="invalid">
                {errors.name?.message}
              </Form.Control.Feedback>
            </Form.Group>

            <Form.Group className="mb-4">
              <Form.Label className="fw-medium">Description</Form.Label>
              <Controller
                name="description"
                control={control}
                render={({ field }) => (
                  <Form.Control
                    {...field}
                    as="textarea"
                    rows={4}
                    placeholder="Optional description"
                    isInvalid={!!errors.description}
                  />
                )}
              />
              <Form.Control.Feedback type="invalid">
                {errors.description?.message}
              </Form.Control.Feedback>
            </Form.Group>
          </div>

          <div className="pt-3 border-top mt-auto d-flex justify-content-end gap-2">
            <Button variant="light" onClick={onHide} disabled={mutation.isPending}>
              Cancel
            </Button>
            <Button variant="primary" type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? (
                <>
                  <Spinner as="span" animation="border" size="sm" role="status" aria-hidden="true" className="me-2" />
                  Saving...
                </>
              ) : (
                'Save Campaign'
              )}
            </Button>
          </div>
        </Form>
      </Offcanvas.Body>
    </Offcanvas>
  );
}
