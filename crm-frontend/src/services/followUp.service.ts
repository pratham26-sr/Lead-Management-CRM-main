import { api } from '../utils/api';

export interface FollowUp {
  id: string;
  leadId: string;
  assignedUserId: string;
  followUpDate: string;
  notes: string | null;
  status: 'PENDING' | 'COMPLETED' | 'MISSED';
  createdAt: string;
  updatedAt: string;
  lead: {
    id: string;
    leadName: string;
    companyName: string | null;
    mobileNumber: string;
  };
  assignedUser: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  };
}

export interface ListFollowUpsParams {
  page?: number;
  limit?: number;
  leadId?: string;
  assignedUserId?: string;
  status?: string;
  dueToday?: boolean;
}

export const FollowUpService = {
  list: async (params?: ListFollowUpsParams) => {
    const response = await api.get<{ data: FollowUp[]; meta: any }>('/follow-ups', { params });
    return response.data;
  },

  getById: async (id: string) => {
    const response = await api.get<{ data: FollowUp }>('/follow-ups/' + id);
    return response.data;
  },

  create: async (data: { leadId: string; assignedUserId: string; followUpDate: string; notes?: string }) => {
    const response = await api.post<{ data: FollowUp }>('/follow-ups', data);
    return response.data;
  },

  update: async (id: string, data: { followUpDate?: string; status?: 'PENDING' | 'COMPLETED' | 'MISSED'; notes?: string }) => {
    const response = await api.patch<{ data: FollowUp }>('/follow-ups/' + id, data);
    return response.data;
  },

  delete: async (id: string) => {
    await api.delete('/follow-ups/' + id);
  },
};
