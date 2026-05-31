import { Response } from 'express';
import { logger } from '../../shared/logger';

class ConnectionManager {
  private connections: Map<string, Set<Response>> = new Map();

  /**
   * Add a new SSE connection for a user
   */
  public addConnection(userId: string, res: Response): void {
    if (!this.connections.has(userId)) {
      this.connections.set(userId, new Set());
    }
    
    this.connections.get(userId)!.add(res);
    logger.debug(`SSE connection added for user ${userId}. Total active connections for user: ${this.connections.get(userId)!.size}`);

    // Cleanup when connection closes
    res.on('close', () => {
      this.removeConnection(userId, res);
    });
  }

  /**
   * Remove a specific SSE connection
   */
  public removeConnection(userId: string, res: Response): void {
    const userConnections = this.connections.get(userId);
    if (userConnections) {
      userConnections.delete(res);
      if (userConnections.size === 0) {
        this.connections.delete(userId);
      }
      logger.debug(`SSE connection removed for user ${userId}`);
    }
  }

  /**
   * Get all active connections for a user
   */
  public getUserConnections(userId: string): Set<Response> | undefined {
    return this.connections.get(userId);
  }

  /**
   * Send an event to a specific user's active connections
   */
  public dispatchToUser(userId: string, eventType: string, payload: any): void {
    const userConnections = this.getUserConnections(userId);
    if (!userConnections || userConnections.size === 0) {
      return; // User is not connected to this specific Node.js pod
    }

    const dataString = JSON.stringify(payload);
    const message = `event: ${eventType}\ndata: ${dataString}\n\n`;

    userConnections.forEach((res) => {
      try {
        res.write(message);
        if (typeof (res as any).flush === 'function') {
          (res as any).flush(); // Flush the gzip buffer added by compression middleware
        }
      } catch (err) {
        logger.error(`Failed to write SSE event to user ${userId}`, { error: err });
        this.removeConnection(userId, res);
      }
    });
  }

  /**
   * Keep connections alive by sending a comment line.
   * Prevents standard Load Balancer idle timeouts.
   */
  public keepAlive(): void {
    let count = 0;
    this.connections.forEach((userConns, userId) => {
      userConns.forEach((res) => {
        try {
          res.write(':\n\n'); // SSE comment
          if (typeof (res as any).flush === 'function') {
            (res as any).flush();
          }
          count++;
        } catch (err) {
          this.removeConnection(userId, res);
        }
      });
    });
    if (count > 0) {
      logger.debug(`Sent keep-alive to ${count} SSE connections`);
    }
  }
}

export const connectionManager = new ConnectionManager();
