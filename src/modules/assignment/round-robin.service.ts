import { getRedisClient } from '../../shared/redis.client';
import { prisma } from '../../shared/prisma.client';
import { logger } from '../../shared/logger';
import { Role } from '@prisma/client';

export const REDIS_KEYS = {
  ROUND_ROBIN_POOL: 'assignment:pool:round-robin',
};

export class RoundRobinService {
  private get redis() {
    return getRedisClient();
  }

  /**
   * Synchronize the Redis pool with active SALES_USERs in the database.
   * This handles activation, deactivation, and initial seeding.
   */
  async syncActiveUsers(): Promise<void> {
    const activeUsers = await prisma.user.findMany({
      where: {
        role: Role.SALES_USER,
        isActive: true,
        deletedAt: null,
      },
      select: { id: true },
    });

    const activeUserIds = activeUsers.map((u) => u.id);

    // Atomically replace the pool: DEL + RPUSH in a single Lua script so no
    // other client can observe the list in an empty or partially-built state.
    const lua = `
      redis.call('DEL', KEYS[1])
      for i, v in ipairs(ARGV) do
        redis.call('RPUSH', KEYS[1], v)
      end
      return #ARGV
    `;

    if (activeUserIds.length > 0) {
      await this.redis.eval(lua, 1, REDIS_KEYS.ROUND_ROBIN_POOL, ...activeUserIds);
    } else {
      // No active users — just delete the key atomically.
      await this.redis.del(REDIS_KEYS.ROUND_ROBIN_POOL);
    }

    logger.info(`RoundRobin pool synchronized`, {
      activeUserCount: activeUserIds.length,
    });
  }

  /**
   * Add a single user to the pool (e.g. on user activation)
   */
  async addUser(userId: string): Promise<void> {
    // Atomically remove any existing occurrence then append to the tail, so the
    // user always appears exactly once without another client seeing the list
    // between the LREM and the RPUSH.
    const lua = `
      redis.call('LREM', KEYS[1], 0, ARGV[1])
      redis.call('RPUSH', KEYS[1], ARGV[1])
      return 1
    `;
    await this.redis.eval(lua, 1, REDIS_KEYS.ROUND_ROBIN_POOL, userId);
    logger.info(`User added to RoundRobin pool`, { userId });
  }

  /**
   * Remove a single user from the pool (e.g. on deactivation/deletion)
   */
  async removeUser(userId: string): Promise<void> {
    await this.redis.lrem(REDIS_KEYS.ROUND_ROBIN_POOL, 0, userId);
    logger.info(`User removed from RoundRobin pool`, { userId });
  }

  /**
   * Atomically get the next user ID and rotate the queue.
   */
  async getNextUser(): Promise<string | null> {
    // LMOVE pops from the left (head) and pushes to the right (tail) atomically.
    const nextUserId = await this.redis.lmove(
      REDIS_KEYS.ROUND_ROBIN_POOL,
      REDIS_KEYS.ROUND_ROBIN_POOL,
      'LEFT',
      'RIGHT'
    );
    return nextUserId;
  }
}

export const roundRobinService = new RoundRobinService();
