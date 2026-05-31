import { parsePagination, buildPaginationMeta } from '../../core/utils/paginate';
import { PaginatedResult } from '../../core/types/pagination';
import { AuditLog } from '@prisma/client';
import { auditLogsRepository, AuditLogQuery } from './audit-logs.repository';

export class AuditLogsService {
  async listLogs(query: AuditLogQuery): Promise<PaginatedResult<AuditLog>> {
    const pagination = parsePagination(query);
    const { logs, total } = await auditLogsRepository.findAll(query, pagination);
    const meta = buildPaginationMeta(total, pagination);
    return { data: logs, meta };
  }
}

export const auditLogsService = new AuditLogsService();
