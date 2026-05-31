import { Request, Response, NextFunction } from 'express';
import { campaignsService } from './campaigns.service';
import { createCampaignSchema, updateCampaignSchema, updateCampaignStatusSchema, campaignQuerySchema } from './campaigns.schema';

export class CampaignsController {
  async createCampaign(req: Request, res: Response, next: NextFunction) {
    try {
      const data = createCampaignSchema.parse(req.body);
      const campaign = await campaignsService.createCampaign(data);
      res.status(201).json({
        success: true,
        message: 'Campaign created successfully',
        data: campaign,
      });
    } catch (error) {
      next(error);
    }
  }

  async getCampaigns(req: Request, res: Response, next: NextFunction) {
    try {
      const query = campaignQuerySchema.parse(req.query);
      const result = await campaignsService.getCampaigns(query);
      res.status(200).json({
        success: true,
        data: result.data,
        meta: result.meta,
      });
    } catch (error) {
      next(error);
    }
  }

  async getCampaignById(req: Request, res: Response, next: NextFunction) {
    try {
      const campaign = await campaignsService.getCampaignById(req.params.id);
      res.status(200).json({
        success: true,
        data: campaign,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateCampaign(req: Request, res: Response, next: NextFunction) {
    try {
      const data = updateCampaignSchema.parse(req.body);
      const campaign = await campaignsService.updateCampaign(req.params.id, data);
      res.status(200).json({
        success: true,
        message: 'Campaign updated successfully',
        data: campaign,
      });
    } catch (error) {
      next(error);
    }
  }

  async updateCampaignStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const { status } = updateCampaignStatusSchema.parse(req.body);
      const campaign = await campaignsService.updateCampaignStatus(req.params.id, status);
      res.status(200).json({
        success: true,
        message: 'Campaign status updated successfully',
        data: campaign,
      });
    } catch (error) {
      next(error);
    }
  }

  async deleteCampaign(req: Request, res: Response, next: NextFunction) {
    try {
      await campaignsService.deleteCampaign(req.params.id);
      res.status(200).json({
        success: true,
        message: 'Campaign deleted successfully',
      });
    } catch (error) {
      next(error);
    }
  }

  async getCampaignStats(req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await campaignsService.getCampaignStats(req.params.id);
      res.status(200).json({
        success: true,
        data: stats,
      });
    } catch (error) {
      next(error);
    }
  }
}

export const campaignsController = new CampaignsController();
