import { Job } from 'bullmq';

import { logger } from '../../shared/logger';
import { LeadAssignmentJobData } from '../queue';
import { assignmentEngineService } from '../../modules/assignment/assignment-engine.service';

/**
 * Lead assignment processor.
 * Handles post-assignment tasks: notifications, activity logging, etc.
 */
export async function leadAssignmentProcessor(
  job: Job<LeadAssignmentJobData>,
): Promise<{ success: boolean; processedAt: Date }> {
  try {
    await assignmentEngineService.processAssignment(job.data);
    
    // Update job progress
    await job.updateProgress(100);
    return { success: true, processedAt: new Date() };
  } catch (error: any) {
    logger.error(`Failed to process lead assignment job`, { jobId: job.id, error: error.message });
    throw error; // Let BullMQ handle retries
  }
}
