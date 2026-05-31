import { LeadSourcesService } from '../../../src/modules/lead-sources/lead-sources.service';
import { leadSourcesRepository } from '../../../src/modules/lead-sources/lead-sources.repository';
import { ConflictError, NotFoundError } from '../../../src/core/errors/HttpErrors';

jest.mock('../../../src/modules/lead-sources/lead-sources.repository');
jest.mock('../../../src/shared/logger', () => ({
  logger: { info: jest.fn(), warn: jest.fn(), error: jest.fn() },
}));

const mockLeadSourcesRepository = leadSourcesRepository as jest.Mocked<
  typeof leadSourcesRepository
>;

const mockSource = {
  id: 'source-id-1',
  name: 'Organic Search',
  description: 'Leads from Google/Bing search results',
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
  _count: { leads: 0 },
};

describe('LeadSourcesService', () => {
  let leadSourcesService: LeadSourcesService;

  beforeEach(() => {
    jest.clearAllMocks();
    leadSourcesService = new LeadSourcesService();
  });

  describe('listSources()', () => {
    it('should return paginated lead sources', async () => {
      mockLeadSourcesRepository.findAll.mockResolvedValue({
        sources: [mockSource],
        total: 1,
      });

      const result = await leadSourcesService.listSources({
        page: 1,
        limit: 10,
        sortBy: 'createdAt',
        sortOrder: 'desc',
      });
      expect(result.data).toHaveLength(1);
      expect(result.data[0].id).toBe('source-id-1');
      expect(result.meta.total).toBe(1);
    });
  });

  describe('getSourceById()', () => {
    it('should return source when found', async () => {
      mockLeadSourcesRepository.findById.mockResolvedValue(mockSource);
      const source = await leadSourcesService.getSourceById('source-id-1');
      expect(source.id).toBe('source-id-1');
    });

    it('should throw NotFoundError when source is not found', async () => {
      mockLeadSourcesRepository.findById.mockResolvedValue(null);
      await expect(leadSourcesService.getSourceById('nonexistent')).rejects.toThrow(NotFoundError);
    });
  });

  describe('createSource()', () => {
    const input = {
      name: 'Referral',
      description: 'Customer referrals',
    };

    it('should create a new lead source successfully', async () => {
      mockLeadSourcesRepository.findByName.mockResolvedValue(null);
      mockLeadSourcesRepository.create.mockResolvedValue({
        ...mockSource,
        name: input.name,
        description: input.description,
      });

      const source = await leadSourcesService.createSource(input);
      expect(source.name).toBe('Referral');
      expect(mockLeadSourcesRepository.create).toHaveBeenCalledWith(input);
    });

    it('should throw ConflictError if source name already exists', async () => {
      mockLeadSourcesRepository.findByName.mockResolvedValue(mockSource);
      await expect(leadSourcesService.createSource(input)).rejects.toThrow(ConflictError);
    });
  });

  describe('updateSource()', () => {
    const input = {
      name: 'Updated Referral',
      description: 'Updated customer referrals',
    };

    it('should update lead source successfully', async () => {
      mockLeadSourcesRepository.findById.mockResolvedValue(mockSource);
      mockLeadSourcesRepository.findByName.mockResolvedValue(null);
      mockLeadSourcesRepository.update.mockResolvedValue({
        ...mockSource,
        name: input.name,
        description: input.description,
      });

      const source = await leadSourcesService.updateSource('source-id-1', input);
      expect(source.name).toBe('Updated Referral');
    });

    it('should throw NotFoundError if source does not exist', async () => {
      mockLeadSourcesRepository.findById.mockResolvedValue(null);
      await expect(leadSourcesService.updateSource('source-id-1', input)).rejects.toThrow(
        NotFoundError,
      );
    });

    it('should throw ConflictError if name is changed to an existing name', async () => {
      mockLeadSourcesRepository.findById.mockResolvedValue(mockSource);
      mockLeadSourcesRepository.findByName.mockResolvedValue({
        ...mockSource,
        id: 'source-id-2',
        name: 'Updated Referral',
      });

      await expect(leadSourcesService.updateSource('source-id-1', input)).rejects.toThrow(
        ConflictError,
      );
    });
  });

  describe('toggleActive()', () => {
    it('should toggle active status successfully', async () => {
      mockLeadSourcesRepository.findById.mockResolvedValue(mockSource);
      mockLeadSourcesRepository.toggleActive.mockResolvedValue({
        ...mockSource,
        isActive: false,
      });

      const source = await leadSourcesService.toggleActive('source-id-1', false);
      expect(source.isActive).toBe(false);
      expect(mockLeadSourcesRepository.toggleActive).toHaveBeenCalledWith('source-id-1', false);
    });

    it('should throw NotFoundError if source does not exist', async () => {
      mockLeadSourcesRepository.findById.mockResolvedValue(null);
      await expect(leadSourcesService.toggleActive('source-id-1', false)).rejects.toThrow(
        NotFoundError,
      );
    });
  });

  describe('deleteSource()', () => {
    it('should soft delete source successfully', async () => {
      mockLeadSourcesRepository.findById.mockResolvedValue(mockSource);
      mockLeadSourcesRepository.softDelete.mockResolvedValue();

      await expect(leadSourcesService.deleteSource('source-id-1')).resolves.not.toThrow();
      expect(mockLeadSourcesRepository.softDelete).toHaveBeenCalledWith('source-id-1');
    });

    it('should throw NotFoundError if source does not exist', async () => {
      mockLeadSourcesRepository.findById.mockResolvedValue(null);
      await expect(leadSourcesService.deleteSource('source-id-1')).rejects.toThrow(NotFoundError);
    });
  });
});
