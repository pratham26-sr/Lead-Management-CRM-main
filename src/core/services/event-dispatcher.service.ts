import { getRedisSubscriberClient } from '../../shared/redis.client';
import { connectionManager } from './connection-manager.service';
import { logger } from '../../shared/logger';

export class EventDispatcher {
  private static isInitialized = false;

  /**
   * Initializes the Redis subscriber to listen for realtime events globally.
   * This should be called once when the Express app starts.
   */
  public static init(): void {
    if (this.isInitialized) return;

    const subscriber = getRedisSubscriberClient();
    
    // Pattern match to catch all user-specific notifications
    const pattern = 'notifications:user:*';

    subscriber.psubscribe(pattern, (err, count) => {
      if (err) {
        logger.error(`Failed to psubscribe to ${pattern}`, { error: err.message });
        return;
      }
      logger.info(`EventDispatcher listening to Redis pattern: ${pattern} (count: ${count})`);
    });

    subscriber.on('pmessage', (_, channel, message) => {
      try {
        // Extract userId from channel "notifications:user:<userId>"
        const channelParts = channel.split(':');
        if (channelParts.length < 3) return;
        const userId = channelParts[2];

        // Parse payload
        const payload = JSON.parse(message);

        // Dispatch to SSE connections holding this userId on THIS specific pod
        connectionManager.dispatchToUser(userId, payload.type, payload.data);
      } catch (error: any) {
        logger.error(`EventDispatcher failed to process pmessage`, { channel, error: error.message });
      }
    });

    // Setup Keep-Alive interval (every 45 seconds) to prevent Load Balancer idle timeouts
    setInterval(() => {
      connectionManager.keepAlive();
    }, 45000);

    this.isInitialized = true;
  }
}
