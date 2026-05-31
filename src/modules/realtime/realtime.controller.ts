import { Request, Response } from 'express';
import { connectionManager } from '../../core/services/connection-manager.service';
import { logger } from '../../shared/logger';

export const realtimeController = {
  /**
   * Subscribe to SSE stream
   */
  subscribe: (req: Request, res: Response) => {
    // Standard SSE Headers
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      'Connection': 'keep-alive',
      'X-Accel-Buffering': 'no', // Disable NGINX buffering
    });

    const userId = req.user?.id;
    if (!userId) {
      res.end();
      return;
    }

    // Register connection
    connectionManager.addConnection(userId, res);

    // Write initial connection success event
    res.write(`event: connected\ndata: {"status": "connected"}\n\n`);
    if (typeof (res as any).flush === 'function') {
      (res as any).flush();
    }

    logger.debug(`User ${userId} subscribed to SSE stream`);

    // req.on('close') is handled by ConnectionManager
  },
};
