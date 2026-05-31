import { api } from '../utils/api';

export interface Lead {
  id: string;
  leadName: string;
  mobileNumber: string;
  companyName: string | null;
  email: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  qualificationStatus: string | null;
  aiCallStatus: string | null;
  priority: string;
  budget: number | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateLeadParams {
  leadName: string;
  mobileNumber: string;
  companyName?: string;
  email?: string;
  priority?: string;
}

export const LeadService = {
  create: async (data: CreateLeadParams) => {
    const response = await api.post<{ data: Lead }>('/leads', data);
    return response.data;
  },
};
