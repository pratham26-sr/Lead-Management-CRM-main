import { ConflictError, NotFoundError } from '../../core/errors/HttpErrors';
import { parsePagination, buildPaginationMeta } from '../../core/utils/paginate';
import { PaginatedResult } from '../../core/types/pagination';
import { logger } from '../../shared/logger';
import { leadStagesRepository, LeadStageDto } from './lead-stages.repository';
import {
  CreateLeadStageInput,
  UpdateLeadStageInput,
  ReorderStagesInput,
  ListLeadStagesQuery,
} from './lead-stages.schema';

export class LeadStagesService {
  /**
   * List lead stages with pagination, search, and filtering.
   */
  async listStages(query: ListLeadStagesQuery): Promise<PaginatedResult<LeadStageDto>> {
    const pagination = parsePagination(query);
    const { stages, total } = await leadStagesRepository.findAll(query, pagination);
    const meta = buildPaginationMeta(total, pagination);
    return { data: stages, meta };
  }

  /**
   * Get a single lead stage by ID.
   */
  async getStageById(id: string): Promise<LeadStageDto> {
    const stage = await leadStagesRepository.findById(id);
    if (!stage) throw new NotFoundError('Lead stage');
    return stage;
  }

  /**
   * Create a new lead stage. Name must be unique.
   */
  async createStage(input: CreateLeadStageInput): Promise<LeadStageDto> {
    const existing = await leadStagesRepository.findByName(input.name);
    if (existing) {
      throw new ConflictError('A lead stage with this name already exists');
    }

    const stage = await leadStagesRepository.create(input);
    logger.info('Lead stage created', { stageId: stage.id, name: stage.name });
    return stage;
  }

  /**
   * Update an existing lead stage. Name uniqueness checked if changing.
   */
  async updateStage(id: string, input: UpdateLeadStageInput): Promise<LeadStageDto> {
    const existing = await leadStagesRepository.findById(id);
    if (!existing) throw new NotFoundError('Lead stage');

    if (input.name && input.name !== existing.name) {
      const duplicate = await leadStagesRepository.findByName(input.name);
      if (duplicate) {
        throw new ConflictError('A lead stage with this name already exists');
      }
    }

    const stage = await leadStagesRepository.update(id, input);
    logger.info('Lead stage updated', { stageId: id });
    return stage;
  }

  /**
   * Toggle active status of a lead stage.
   */
  async toggleActive(id: string, isActive: boolean): Promise<LeadStageDto> {
    const existing = await leadStagesRepository.findById(id);
    if (!existing) throw new NotFoundError('Lead stage');

    const stage = await leadStagesRepository.toggleActive(id, isActive);
    logger.info(`Lead stage ${isActive ? 'activated' : 'deactivated'}`, { stageId: id });
    return stage;
  }

  /**
   * Reorder lead stages by updating sequence values atomically.
   */
  async reorderStages(input: ReorderStagesInput): Promise<void> {
    // Validate all stage IDs exist
    for (const item of input.stages) {
      const exists = await leadStagesRepository.exists(item.id);
      if (!exists) {
        throw new NotFoundError(`Lead stage (${item.id})`);
      }
    }

    await leadStagesRepository.reorder(input.stages);
    logger.info('Lead stages reordered', { count: input.stages.length });
  }

  /**
   * Soft delete a lead stage.
   */
  async deleteStage(id: string): Promise<void> {
    const existing = await leadStagesRepository.findById(id);
    if (!existing) throw new NotFoundError('Lead stage');

    await leadStagesRepository.softDelete(id);
    logger.info('Lead stage soft-deleted', { stageId: id });
  }
}

export const leadStagesService = new LeadStagesService();
