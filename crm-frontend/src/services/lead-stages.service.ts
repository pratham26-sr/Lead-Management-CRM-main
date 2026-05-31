import axios from './axios';

const API_BASE = '';

export interface LeadStageItem {
  id: string;
  name: string;
  sequence: number;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  _count: {
    leads: number;
    history: number;
  };
}

export interface LeadStagesListParams {
  page?: number;
  limit?: number;
  search?: string;
  isActive?: string;
  sortBy?: string;
  sortOrder?: string;
}

export interface CreateLeadStagePayload {
  name: string;
  sequence?: number;
}

export interface UpdateLeadStagePayload {
  name?: string;
  sequence?: number;
}

export const LeadStagesService = {
  list: async (params?: LeadStagesListParams) => {
    const res = await axios.get(`${API_BASE}/lead-stages`, { params, withCredentials: true });
    return res.data;
  },

  getById: async (id: string) => {
    const res = await axios.get(`${API_BASE}/lead-stages/${id}`, { withCredentials: true });
    return res.data;
  },

  create: async (data: CreateLeadStagePayload) => {
    const res = await axios.post(`${API_BASE}/lead-stages`, data, { withCredentials: true });
    return res.data;
  },

  update: async (id: string, data: UpdateLeadStagePayload) => {
    const res = await axios.patch(`${API_BASE}/lead-stages/${id}`, data, { withCredentials: true });
    return res.data;
  },

  toggleActive: async (id: string, isActive: boolean) => {
    const res = await axios.patch(`${API_BASE}/lead-stages/${id}/activate`, { isActive }, { withCredentials: true });
    return res.data;
  },

  reorder: async (stages: Array<{ id: string; sequence: number }>) => {
    const res = await axios.patch(`${API_BASE}/lead-stages/reorder`, { stages }, { withCredentials: true });
    return res.data;
  },

  delete: async (id: string) => {
    const res = await axios.delete(`${API_BASE}/lead-stages/${id}`, { withCredentials: true });
    return res.data;
  },
};
