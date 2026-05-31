import axios from './axios';

const API_BASE = '';

export interface LeadSourceItem {
  id: string;
  name: string;
  description: string | null;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  _count: {
    leads: number;
  };
}

export interface LeadSourcesListParams {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: string;
  sortBy?: string;
  sortOrder?: string;
}

export interface CreateLeadSourcePayload {
  name: string;
  description?: string;
}

export interface UpdateLeadSourcePayload {
  name?: string;
  description?: string | null;
}

export const LeadSourcesService = {
  list: async (params?: LeadSourcesListParams) => {
    const res = await axios.get(`${API_BASE}/lead-sources`, { params, withCredentials: true });
    return res.data;
  },

  getById: async (id: string) => {
    const res = await axios.get(`${API_BASE}/lead-sources/${id}`, { withCredentials: true });
    return res.data;
  },

  create: async (data: CreateLeadSourcePayload) => {
    const res = await axios.post(`${API_BASE}/lead-sources`, data, { withCredentials: true });
    return res.data;
  },

  update: async (id: string, data: UpdateLeadSourcePayload) => {
    const res = await axios.patch(`${API_BASE}/lead-sources/${id}`, data, { withCredentials: true });
    return res.data;
  },

  toggleActive: async (id: string, isActive: boolean) => {
    const res = await axios.patch(`${API_BASE}/lead-sources/${id}/activate`, { isActive }, { withCredentials: true });
    return res.data;
  },

  delete: async (id: string) => {
    const res = await axios.delete(`${API_BASE}/lead-sources/${id}`, { withCredentials: true });
    return res.data;
  },
};
