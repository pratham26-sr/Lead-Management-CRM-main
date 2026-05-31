import { LeadStagesService } from '../../../src/modules/lead-stages/lead-stages.service';
import { leadStagesRepository, LeadStageDto } from '../../../src/modules/lead-stages/lead-stages.repository';
import { ConflictError, NotFoundError } from '../../../src/core/errors/HttpErrors';

jest.mock('../../../src/modules/lead-stages/lead-stages.repository');
jest.mock('../../../src/shared/logger', () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));

const mockLeadStagesRepository = leadStagesRepository as jest.Mocked<
  typeof leadStagesRepository
>;

const mockStage: LeadStageDto = {
  id: 'stage-id-1',
  name: 'New Stage',
  sequence: 1,
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
  _count: { leads: 0, history: 0 },
};

describe('LeadStagesService', () => {
  let leadStagesService: LeadStagesService;

  beforeEach(() => {
    jest.clearAllMocks();
    leadStagesService = new LeadStagesService();
  });

  describe('listStages()', () => {
    it('should return paginated lead stages', async () => {
      mockLeadStagesRepository.findAll.mockResolvedValue({
        stages: [mockStage],
        total: 1,
      });

      const result = await leadStagesService.listStages({
        page: 1,
        limit: 10,
        sortBy: 'sequence',
        sortOrder: 'asc',
      });
      expect(result.data).toHaveLength(1);
      expect(result.data[0].id).toBe('stage-id-1');
      expect(result.meta.total).toBe(1);
    });
  });

  describe('getStageById()', () => {
    it('should return stage when found', async () => {
      mockLeadStagesRepository.findById.mockResolvedValue(mockStage);
      const stage = await leadStagesService.getStageById('stage-id-1');
      expect(stage.id).toBe('stage-id-1');
    });

    it('should throw NotFoundError when stage is not found', async () => {
      mockLeadStagesRepository.findById.mockResolvedValue(null);
      await expect(leadStagesService.getStageById('nonexistent')).rejects.toThrow(NotFoundError);
    });
  });

  describe('createStage()', () => {
    const input = {
      name: 'Stage B',
      sequence: 2,
    };

    it('should create a new lead stage successfully', async () => {
      mockLeadStagesRepository.findByName.mockResolvedValue(null);
      mockLeadStagesRepository.create.mockResolvedValue({
        ...mockStage,
        name: input.name,
        sequence: input.sequence,
      });

      const stage = await leadStagesService.createStage(input);
      expect(stage.name).toBe('Stage B');
      expect(mockLeadStagesRepository.create).toHaveBeenCalledWith(input);
    });

    it('should throw ConflictError if stage name already exists', async () => {
      mockLeadStagesRepository.findByName.mockResolvedValue(mockStage);
      await expect(leadStagesService.createStage(input)).rejects.toThrow(ConflictError);
    });
  });

  describe('updateStage()', () => {
    const input = {
      name: 'Updated Stage',
      sequence: 3,
    };

    it('should update lead stage successfully', async () => {
      mockLeadStagesRepository.findById.mockResolvedValue(mockStage);
      mockLeadStagesRepository.findByName.mockResolvedValue(null);
      mockLeadStagesRepository.update.mockResolvedValue({
        ...mockStage,
        name: input.name,
        sequence: input.sequence,
      });

      const stage = await leadStagesService.updateStage('stage-id-1', input);
      expect(stage.name).toBe('Updated Stage');
    });

    it('should throw NotFoundError if stage does not exist', async () => {
      mockLeadStagesRepository.findById.mockResolvedValue(null);
      await expect(leadStagesService.updateStage('stage-id-1', input)).rejects.toThrow(
        NotFoundError,
      );
    });

    it('should throw ConflictError if name is changed to an existing name', async () => {
      mockLeadStagesRepository.findById.mockResolvedValue(mockStage);
      mockLeadStagesRepository.findByName.mockResolvedValue({
        ...mockStage,
        id: 'stage-id-2',
        name: 'Updated Stage',
      });

      await expect(leadStagesService.updateStage('stage-id-1', input)).rejects.toThrow(
        ConflictError,
      );
    });
  });

  describe('toggleActive()', () => {
    it('should toggle active status successfully', async () => {
      mockLeadStagesRepository.findById.mockResolvedValue(mockStage);
      mockLeadStagesRepository.toggleActive.mockResolvedValue({
        ...mockStage,
        isActive: false,
      });

      const stage = await leadStagesService.toggleActive('stage-id-1', false);
      expect(stage.isActive).toBe(false);
      expect(mockLeadStagesRepository.toggleActive).toHaveBeenCalledWith('stage-id-1', false);
    });

    it('should throw NotFoundError if stage does not exist', async () => {
      mockLeadStagesRepository.findById.mockResolvedValue(null);
      await expect(leadStagesService.toggleActive('stage-id-1', false)).rejects.toThrow(
        NotFoundError,
      );
    });
  });

  describe('reorderStages()', () => {
    const input = {
      stages: [
        { id: 'stage-id-1', sequence: 2 },
        { id: 'stage-id-2', sequence: 1 },
      ],
    };

    it('should reorder stages successfully when all IDs exist', async () => {
      mockLeadStagesRepository.exists.mockResolvedValue(true);
      mockLeadStagesRepository.reorder.mockResolvedValue();

      await expect(leadStagesService.reorderStages(input)).resolves.not.toThrow();
      expect(mockLeadStagesRepository.reorder).toHaveBeenCalledWith(input.stages);
    });

    it('should throw NotFoundError if any stage ID does not exist', async () => {
      mockLeadStagesRepository.exists.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
      await expect(leadStagesService.reorderStages(input)).rejects.toThrow(NotFoundError);
    });
  });

  describe('deleteStage()', () => {
    it('should soft delete stage successfully', async () => {
      mockLeadStagesRepository.findById.mockResolvedValue(mockStage);
      mockLeadStagesRepository.softDelete.mockResolvedValue();

      await expect(leadStagesService.deleteStage('stage-id-1')).resolves.not.toThrow();
      expect(mockLeadStagesRepository.softDelete).toHaveBeenCalledWith('stage-id-1');
    });

    it('should throw NotFoundError if stage does not exist', async () => {
      mockLeadStagesRepository.findById.mockResolvedValue(null);
      await expect(leadStagesService.deleteStage('stage-id-1')).rejects.toThrow(NotFoundError);
    });
  });
});
