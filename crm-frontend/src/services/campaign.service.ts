import api from './axios';
export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface Campaign {
  id: string;
  name: string;
  description: string | null;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  updatedAt: string;
}

export interface CreateCampaignDto {
  name: string;
  description?: string;
  status?: 'ACTIVE' | 'INACTIVE';
}

export interface UpdateCampaignDto {
  name?: string;
  description?: string;
}

export interface CampaignStats {
  leadCount: number;
}

class CampaignService {
  private readonly baseUrl = '/campaigns';

  async getCampaigns(params?: {
    page?: number;
    limit?: number;
    search?: string;
    status?: string;
  }): Promise<PaginatedResponse<Campaign>> {
    const response = await api.get<PaginatedResponse<Campaign>>(this.baseUrl, { params });
    return response.data;
  }

  async getCampaignById(id: string): Promise<Campaign> {
    const response = await api.get<{ data: Campaign }>(`${this.baseUrl}/${id}`);
    return response.data.data;
  }

  async createCampaign(data: CreateCampaignDto): Promise<Campaign> {
    const response = await api.post<{ data: Campaign }>(this.baseUrl, data);
    return response.data.data;
  }

  async updateCampaign(id: string, data: UpdateCampaignDto): Promise<Campaign> {
    const response = await api.patch<{ data: Campaign }>(`${this.baseUrl}/${id}`, data);
    return response.data.data;
  }

  async updateCampaignStatus(id: string, status: 'ACTIVE' | 'INACTIVE'): Promise<Campaign> {
    const response = await api.patch<{ data: Campaign }>(`${this.baseUrl}/${id}/status`, { status });
    return response.data.data;
  }

  async deleteCampaign(id: string): Promise<void> {
    await api.delete(`${this.baseUrl}/${id}`);
  }

  async getCampaignStats(id: string): Promise<CampaignStats> {
    const response = await api.get<{ data: CampaignStats }>(`${this.baseUrl}/${id}/stats`);
    return response.data.data;
  }
}

export const campaignService = new CampaignService();
