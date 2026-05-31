import api from './axios';

export interface ReportFilters {
  startDate?: string;
  endDate?: string;
  userId?: string;
  assignedUserId?: string;
  campaignId?: string;
  sourceId?: string;
}

const buildQueryString = (filters?: ReportFilters) => {
  if (!filters) return '';
  const params = new URLSearchParams();
  Object.entries(filters).forEach(([key, value]) => {
    if (value) params.append(key, value);
  });
  const qs = params.toString();
  return qs ? `?${qs}` : '';
};

export const reportsService = {
  getDashboardKPIs: async (filters?: Pick<ReportFilters, 'startDate' | 'endDate'>) => {
    const response = await api.get(`/reports/dashboard-kpis${buildQueryString(filters)}`);
    return response.data;
  },

  getCampaignReport: async (filters?: ReportFilters) => {
    const response = await api.get(`/reports/campaigns${buildQueryString(filters)}`);
    return response.data;
  },

  getSourceReport: async (filters?: ReportFilters) => {
    const response = await api.get(`/reports/sources${buildQueryString(filters)}`);
    return response.data;
  },

  getStageReport: async (filters?: ReportFilters) => {
    const response = await api.get(`/reports/stages${buildQueryString(filters)}`);
    return response.data;
  },

  getFollowUpReport: async (filters?: ReportFilters) => {
    const response = await api.get(`/reports/follow-ups${buildQueryString(filters)}`);
    return response.data;
  },

  getUserPerformanceReport: async (filters?: ReportFilters) => {
    const response = await api.get(`/reports/users${buildQueryString(filters)}`);
    return response.data;
  },

  getConversionReport: async (filters?: ReportFilters) => {
    const response = await api.get(`/reports/conversions${buildQueryString(filters)}`);
    return response.data;
  },

  getDailyActivityReport: async (filters?: ReportFilters) => {
    const response = await api.get(`/reports/daily-activity${buildQueryString(filters)}`);
    return response.data;
  },

  getExcelUploadReport: async (filters?: ReportFilters) => {
    const response = await api.get(`/reports/excel-uploads${buildQueryString(filters)}`);
    return response.data;
  },

  getDuplicateLeadReport: async () => {
    const response = await api.get(`/reports/duplicates`);
    return response.data;
  },
};
