import api from './axios';

export interface AuditLog {
  id: string;
  userId: string | null;
  userEmail: string | null;
  userName: string | null;
  action: string;
  resourceType: string | null;
  resourceId: string | null;
  ipAddress: string | null;
  userAgent: string | null;
  metadata: Record<string, any> | null;
  createdAt: string;
}

export interface PaginatedAuditLogsResponse {
  data: AuditLog[];
  meta: {
    total: number;
    page: number;
    limit: number;
    totalPages: number;
  };
}

export interface AuditLogFilters {
  page?: number;
  limit?: number;
  startDate?: string;
  endDate?: string;
  action?: string;
  userId?: string;
  resourceType?: string;
}

class AuditService {
  private readonly baseUrl = '/audit-logs';

  async getAuditLogs(params?: AuditLogFilters): Promise<PaginatedAuditLogsResponse> {
    const response = await api.get<PaginatedAuditLogsResponse>(this.baseUrl, { params });
    return response.data;
  }
}

export const auditService = new AuditService();
