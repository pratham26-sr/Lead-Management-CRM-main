import { Job } from 'bullmq';

import { logger } from '../../shared/logger';
import { CheckMissedFollowUpsJobData } from '../queue';
import { followUpsRepository } from '../../modules/follow-ups/follow-ups.repository';
import { followUpsService } from '../../modules/follow-ups/follow-ups.service';

/**
 * Follow-up processor.
 * Handles the recurring check-missed-followups job:
 *   - Queries for all PENDING follow-ups whose followUpDate is in the past.
 *   - Delegates to followUpsService.markFollowUpMissed() for each one, which
 *     persists the MISSED status, fires the in-app notification, and writes a
 *     LeadActivity record.
 */
export async function followUpProcessor(
  job: Job<CheckMissedFollowUpsJobData>,
): Promise<{ processed: number; markedMissed: number; errors: number }> {
  logger.info(`Processing check-missed-followups job`, { jobId: job.id });

  const overdueFollowUps = await followUpsRepository.findOverduePending();

  let markedMissed = 0;
  let errors = 0;

  for (const followUp of overdueFollowUps) {
    try {
      await followUpsService.markFollowUpMissed(followUp.id);
      markedMissed++;
    } catch (error: any) {
      errors++;
      logger.error(`Failed to mark follow-up as missed`, {
        followUpId: followUp.id,
        leadId: followUp.leadId,
        error: error.message,
      });
    }
  }

  await job.updateProgress(100);

  logger.info(`check-missed-followups job finished`, {
    jobId: job.id,
    processed: overdueFollowUps.length,
    markedMissed,
    errors,
  });

  return { processed: overdueFollowUps.length, markedMissed, errors };
}
