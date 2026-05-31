import { AppError } from '../../core/errors/AppError';
import { campaignsRepository } from './campaigns.repository';
import { CreateCampaignInput, UpdateCampaignInput, CampaignQueryInput } from './campaigns.schema';

export class CampaignsService {
  async createCampaign(data: CreateCampaignInput) {
    const existing = await campaignsRepository.findByName(data.name);
    if (existing) {
      throw new AppError('Campaign with this name already exists', 400);
    }
    return campaignsRepository.create(data);
  }

  async getCampaigns(query: CampaignQueryInput) {
    return campaignsRepository.findAll(query);
  }

  async getCampaignById(id: string) {
    const campaign = await campaignsRepository.findById(id);
    if (!campaign) {
      throw new AppError('Campaign not found', 404);
    }
    return campaign;
  }

  async updateCampaign(id: string, data: UpdateCampaignInput) {
    const campaign = await this.getCampaignById(id);

    if (data.name && data.name.toLowerCase() !== campaign.name.toLowerCase()) {
      const existing = await campaignsRepository.findByName(data.name);
      if (existing) {
        throw new AppError('Campaign with this name already exists', 400);
      }
    }

    return campaignsRepository.update(id, data);
  }

  async updateCampaignStatus(id: string, status: 'ACTIVE' | 'INACTIVE') {
    await this.getCampaignById(id);
    return campaignsRepository.update(id, { status });
  }

  async deleteCampaign(id: string) {
    await this.getCampaignById(id);

    // Protection: Prevent soft-deleting a Campaign if it has associated active Leads
    const stats = await campaignsRepository.getCampaignStats(id);
    if (stats.leadCount > 0) {
      throw new AppError(`Cannot delete campaign. It still has ${stats.leadCount} active leads associated with it.`, 400);
    }

    return campaignsRepository.softDelete(id);
  }

  async getCampaignStats(id: string) {
    await this.getCampaignById(id);
    return campaignsRepository.getCampaignStats(id);
  }
}

export const campaignsService = new CampaignsService();
