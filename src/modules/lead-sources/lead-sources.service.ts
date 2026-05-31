import { ConflictError, NotFoundError } from '../../core/errors/HttpErrors';
import { parsePagination, buildPaginationMeta } from '../../core/utils/paginate';
import { PaginatedResult } from '../../core/types/pagination';
import { logger } from '../../shared/logger';
import { leadSourcesRepository, LeadSourceDto } from './lead-sources.repository';
import {
  CreateLeadSourceInput,
  UpdateLeadSourceInput,
  ListLeadSourcesQuery,
} from './lead-sources.schema';

export class LeadSourcesService {
  /**
   * List lead sources with pagination, search, and filtering.
   */
  async listSources(query: ListLeadSourcesQuery): Promise<PaginatedResult<LeadSourceDto>> {
    const pagination = parsePagination(query);
    const { sources, total } = await leadSourcesRepository.findAll(query, pagination);
    const meta = buildPaginationMeta(total, pagination);
    return { data: sources, meta };
  }

  /**
   * Get a single lead source by ID.
   */
  async getSourceById(id: string): Promise<LeadSourceDto> {
    const source = await leadSourcesRepository.findById(id);
    if (!source) throw new NotFoundError('Lead source');
    return source;
  }

  /**
   * Create a new lead source. Name must be unique.
   */
  async createSource(input: CreateLeadSourceInput): Promise<LeadSourceDto> {
    const existing = await leadSourcesRepository.findByName(input.name);
    if (existing) {
      throw new ConflictError('A lead source with this name already exists');
    }

    const source = await leadSourcesRepository.create(input);
    logger.info('Lead source created', { sourceId: source.id, name: source.name });
    return source;
  }

  /**
   * Update an existing lead source. Name uniqueness checked if changing.
   */
  async updateSource(id: string, input: UpdateLeadSourceInput): Promise<LeadSourceDto> {
    const existing = await leadSourcesRepository.findById(id);
    if (!existing) throw new NotFoundError('Lead source');

    // Check name uniqueness if name is being changed
    if (input.name && input.name !== existing.name) {
      const duplicate = await leadSourcesRepository.findByName(input.name);
      if (duplicate) {
        throw new ConflictError('A lead source with this name already exists');
      }
    }

    const source = await leadSourcesRepository.update(id, input);
    logger.info('Lead source updated', { sourceId: id });
    return source;
  }

  /**
   * Toggle active status of a lead source.
   */
  async toggleActive(id: string, isActive: boolean): Promise<LeadSourceDto> {
    const existing = await leadSourcesRepository.findById(id);
    if (!existing) throw new NotFoundError('Lead source');

    const source = await leadSourcesRepository.toggleActive(id, isActive);
    logger.info(`Lead source ${isActive ? 'activated' : 'deactivated'}`, { sourceId: id });
    return source;
  }

  /**
   * Soft delete a lead source. Sets deletedAt and deactivates.
   */
  async deleteSource(id: string): Promise<void> {
    const existing = await leadSourcesRepository.findById(id);
    if (!existing) throw new NotFoundError('Lead source');

    await leadSourcesRepository.softDelete(id);
    logger.info('Lead source soft-deleted', { sourceId: id });
  }
}

export const leadSourcesService = new LeadSourcesService();
