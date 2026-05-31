import { getRedisClient } from '../../shared/redis.client';
import { logger } from '../../shared/logger';

export interface RealtimeEventPayload {
  type: string;
  data: any;
  timestamp: string;
}

export class NotificationPublisher {
  /**
   * Publishes an event to a specific user's Redis channel
   * Format: notifications:user:<userId>
   */
  public static async publishToUser(userId: string, eventType: string, data: any): Promise<void> {
    const channel = `notifications:user:${userId}`;
    const payload: RealtimeEventPayload = {
      type: eventType,
      data,
      timestamp: new Date().toISOString(),
    };

    try {
      const client = getRedisClient();
      const message = JSON.stringify(payload);
      await client.publish(channel, message);
      logger.debug(`Published event ${eventType} to channel ${channel}`);
    } catch (error: any) {
      logger.error(`Failed to publish realtime event to user ${userId}`, { error: error.message });
      // We don't throw here. Realtime failure shouldn't crash the background jobs.
      // Notifications are still saved in PostgreSQL.
    }
  }
}
