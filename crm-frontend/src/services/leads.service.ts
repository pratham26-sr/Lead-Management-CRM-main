import axios from './axios';

const API_BASE = '';

export interface LeadItem {
  id: string;
  leadName: string;
  companyName: string | null;
  mobileNumber: string;
  alternateMobileNumber: string | null;
  email: string | null;
  city: string | null;
  state: string | null;
  country: string | null;
  businessType: string | null;
  requirementType: string | null;
  currentProcess: string | null;
  budget: number | null;
  timeline: string | null;
  expectedCloseDate: string | null;
  remarks: string | null;
  description: string | null;
  qualificationStatus: 'QUALIFIED' | 'NOT_QUALIFIED' | 'INTERESTED_FUTURE' | 'NOT_INTERESTED' | 'INVALID_NUMBER' | 'NOT_REACHABLE' | 'CALL_BACK_LATER' | 'WRONG_NUMBER' | 'DUPLICATE' | null;
  aiCallStatus: 'PENDING' | 'IN_PROGRESS' | 'COMPLETED' | 'FAILED' | 'SKIPPED' | null;
  priority: string;
  createdAt: string;
  updatedAt: string;
  assignedTo: { id: string; firstName: string; lastName: string; email: string; avatarUrl: string | null } | null;
  createdBy: { id: string; firstName: string; lastName: string; email: string };
  campaign: { id: string; name: string } | null;
  leadSource: { id: string; name: string } | null;
  leadStage: { id: string; name: string } | null;
  tags: Array<{ id: string; tag: string }>;
  _count: { activities: number; documents: number };
}

export interface LeadActivityItem {
  id: string;
  leadId: string;
  createdById: string;
  type: 'NOTE' | 'CALL' | 'EMAIL' | 'MEETING' | 'TASK' | 'STATUS_CHANGE' | 'ASSIGNMENT_CHANGE' | 'DOCUMENT_UPLOAD' | 'SYSTEM';
  title: string;
  description: string | null;
  metadata: any;
  createdAt: string;
  createdBy: { id: string; firstName: string; lastName: string };
}

export interface PipelineStats {
  totalBudget: number;
  stageDistribution: Array<{
    stageId: string;
    stageName: string;
    count: number;
    totalBudget: number;
  }>;
}

export interface UploadRow {
  rowNumber: number;
  status: 'valid' | 'duplicate' | 'invalid';
  data: any;
  errors: string[];
}

export interface UploadPreviewResult {
  totalRows: number;
  validRows: number;
  duplicateRows: number;
  invalidRows: number;
  rows: UploadRow[];
}

export interface UploadConfirmResult {
  imported: number;
  skipped: number;
  failed: number;
}

export const leadsService = {
  /**
   * Get all leads with sorting and pagination
   */
  async getLeads(params: any) {
    const res = await axios.get(`${API_BASE}/leads`, { params, withCredentials: true });
    return res.data;
  },

  /**
   * Get a single lead by ID
   */
  async getLeadById(id: string): Promise<LeadItem> {
    const res = await axios.get(`${API_BASE}/leads/${id}`, { withCredentials: true });
    return res.data.data;
  },

  /**
   * Check for duplicate mobile numbers
   */
  async checkMobile(mobileNumber: string): Promise<{ exists: boolean; lead: { id: string; leadName: string } | null }> {
    const res = await axios.get(`${API_BASE}/leads/check-mobile`, {
      params: { mobileNumber },
      withCredentials: true,
    });
    return res.data.data;
  },

  /**
   * Create a new lead
   */
  async createLead(data: any): Promise<{ success: boolean; data: LeadItem; warning: string | null }> {
    const res = await axios.post(`${API_BASE}/leads`, data, { withCredentials: true });
    return res.data;
  },

  /**
   * Update a lead profile
   */
  async updateLead(id: string, data: any): Promise<{ success: boolean; data: LeadItem; warning: string | null }> {
    const res = await axios.patch(`${API_BASE}/leads/${id}`, data, { withCredentials: true });
    return res.data;
  },

  /**
   * Soft delete a lead
   */
  async deleteLead(id: string): Promise<void> {
    await axios.delete(`${API_BASE}/leads/${id}`, { withCredentials: true });
  },

  /**
   * Get lead activity timeline log
   */
  async getLeadActivities(id: string, params?: any) {
    const res = await axios.get(`${API_BASE}/leads/${id}/activities`, { params, withCredentials: true });
    return res.data;
  },

  /**
   * Add a new activity to a lead's timeline
   */
  async addLeadActivity(id: string, data: any): Promise<any> {
    const res = await axios.post(`${API_BASE}/leads/${id}/activities`, data, { withCredentials: true });
    return res.data;
  },

  /**
   * Get pipeline stats distribution
   */
  async getPipelineStats(): Promise<PipelineStats> {
    const res = await axios.get(`${API_BASE}/leads/pipeline/stats`, { withCredentials: true });
    return res.data.data;
  },

  /**
   * Download Excel template as Blob
   */
  async downloadTemplate(): Promise<Blob> {
    const res = await axios.get(`${API_BASE}/leads/upload/template`, {
      responseType: 'blob',
      withCredentials: true,
    });
    return res.data;
  },

  /**
   * Post file and generate validation preview
   */
  async previewUpload(file: File): Promise<UploadPreviewResult> {
    const formData = new FormData();
    formData.append('file', file);
    const res = await axios.post(`${API_BASE}/leads/upload/preview`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      withCredentials: true,
    });
    return res.data.data;
  },

  /**
   * Post same file to confirm database import
   */
  async confirmUpload(file: File): Promise<UploadConfirmResult> {
    const formData = new FormData();
    formData.append('file', file);
    const res = await axios.post(`${API_BASE}/leads/upload/confirm`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      withCredentials: true,
    });
    return res.data.data;
  },
};
