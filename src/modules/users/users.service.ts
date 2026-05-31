import { Role } from '@prisma/client';

import { ConflictError, ForbiddenError, NotFoundError } from '../../core/errors/HttpErrors';
import { hashPassword } from '../../core/utils/hash';
import { parsePagination, buildPaginationMeta } from '../../core/utils/paginate';
import { PaginatedResult } from '../../core/types/pagination';
import { logger } from '../../shared/logger';
import { usersRepository, UserDto } from './users.repository';
import {
  CreateUserInput,
  UpdateUserInput,
  UpdateUserRoleInput,
  ListUsersQuery,
} from './users.schema';
import { roundRobinService } from '../assignment/round-robin.service';

export class UsersService {
  /**
   * List users with pagination, search, and filtering.
   */
  async listUsers(query: ListUsersQuery): Promise<PaginatedResult<UserDto>> {
    const pagination = parsePagination(query);
    const { users, total } = await usersRepository.findAll(query, pagination);
    const meta = buildPaginationMeta(total, pagination);
    return { data: users, meta };
  }

  /**
   * Get a single user by ID.
   */
  async getUserById(id: string): Promise<UserDto> {
    const user = await usersRepository.findById(id);
    if (!user) throw new NotFoundError('User');
    return user;
  }

  /**
   * Create a new user (Admin+ only).
   */
  async createUser(input: CreateUserInput, actorRole: Role): Promise<UserDto> {
    // Only SUPER_ADMIN can create other SUPER_ADMINs or ADMINs
    if (input.role === Role.SUPER_ADMIN && actorRole !== Role.SUPER_ADMIN) {
      throw new ForbiddenError('Only Super Admins can create Super Admin accounts');
    }
    if (input.role === Role.ADMIN && actorRole === Role.SALES_USER) {
      throw new ForbiddenError('Insufficient permissions to create Admin accounts');
    }

    const existing = await usersRepository.findByEmail(input.email);
    if (existing) {
      throw new ConflictError('A user with this email already exists');
    }

    const passwordHash = await hashPassword(input.password);
    const user = await usersRepository.create({ ...input, passwordHash });

    logger.info(`User created by admin`, { userId: user.id, role: user.role });
    
    // Sync pool if sales user
    if (user.role === Role.SALES_USER && user.isActive) {
      await roundRobinService.addUser(user.id);
    }
    
    return user;
  }

  /**
   * Update a user's profile.
   */
  async updateUser(
    id: string,
    input: UpdateUserInput,
    actorId: string,
    actorRole: Role,
  ): Promise<UserDto> {
    const existing = await usersRepository.findById(id);
    if (!existing) throw new NotFoundError('User');

    // SALES_USER can only update themselves
    if (actorRole === Role.SALES_USER && actorId !== id) {
      throw new ForbiddenError('You can only update your own profile');
    }

    // Only SUPER_ADMIN can activate/deactivate users
    if (input.isActive !== undefined && actorRole !== Role.SUPER_ADMIN && actorId !== id) {
      throw new ForbiddenError('Only Super Admins can change user active status');
    }

    const user = await usersRepository.update(id, input);
    logger.info(`User updated`, { userId: id, actorId, actorRole });
    
    // Sync pool just in case role or active status changed
    await roundRobinService.syncActiveUsers();
    
    return user;
  }

  /**
   * Update a user's role (SUPER_ADMIN only).
   */
  async updateUserRole(
    id: string,
    input: UpdateUserRoleInput,
    actorId: string,
  ): Promise<UserDto> {
    if (actorId === id) {
      throw new ForbiddenError('You cannot change your own role');
    }

    const existing = await usersRepository.findById(id);
    if (!existing) throw new NotFoundError('User');

    const user = await usersRepository.updateRole(id, input);
    logger.info(`User role changed`, { userId: id, newRole: input.role, actorId });
    
    await roundRobinService.syncActiveUsers();
    
    return user;
  }

  /**
   * Soft delete a user.
   */
  async deleteUser(id: string, actorId: string, actorRole: Role): Promise<void> {
    if (actorId === id) {
      throw new ForbiddenError('You cannot delete your own account');
    }

    const existing = await usersRepository.findById(id);
    if (!existing) throw new NotFoundError('User');

    // ADMIN cannot delete SUPER_ADMIN
    if (existing.role === Role.SUPER_ADMIN && actorRole !== Role.SUPER_ADMIN) {
      throw new ForbiddenError('Cannot delete a Super Admin account');
    }

    await usersRepository.softDelete(id);
    logger.info(`User soft-deleted`, { userId: id, actorId });
    
    await roundRobinService.removeUser(id);
  }

  /**
   * Get user counts by role for dashboard stats.
   */
  async getUserStats(): Promise<Record<string, number>> {
    return usersRepository.countByRole();
  }
}

export const usersService = new UsersService();
