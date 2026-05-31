import { Prisma } from '@prisma/client';

import { prisma } from '../../shared/prisma.client';
import { PaginationOptions } from '../../core/types/pagination';
import { CreateUserInput, UpdateUserInput, UpdateUserRoleInput, ListUsersQuery } from './users.schema';

// Exclude password hash from all user queries
const userSelect = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  role: true,
  isActive: true,
  isEmailVerified: true,
  avatarUrl: true,
  phone: true,
  lastLoginAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.UserSelect;

export type UserDto = Prisma.UserGetPayload<{ select: typeof userSelect }>;

export class UsersRepository {
  async findAll(
    query: ListUsersQuery,
    pagination: PaginationOptions,
  ): Promise<{ users: UserDto[]; total: number }> {
    const where: Prisma.UserWhereInput = {
      deletedAt: null,
      ...(query.search && {
        OR: [
          { email: { contains: query.search, mode: 'insensitive' } },
          { firstName: { contains: query.search, mode: 'insensitive' } },
          { lastName: { contains: query.search, mode: 'insensitive' } },
        ],
      }),
      ...(query.role && { role: query.role }),
      ...(query.isActive !== undefined && { isActive: query.isActive }),
    };

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        select: userSelect,
        skip: pagination.skip,
        take: pagination.limit,
        orderBy: { [query.sortBy]: query.sortOrder },
      }),
      prisma.user.count({ where }),
    ]);

    return { users, total };
  }

  async findById(id: string): Promise<UserDto | null> {
    return prisma.user.findFirst({
      where: { id, deletedAt: null },
      select: userSelect,
    });
  }

  async findByEmail(email: string): Promise<UserDto | null> {
    return prisma.user.findFirst({
      where: { email, deletedAt: null },
      select: userSelect,
    });
  }

  async create(data: CreateUserInput & { passwordHash: string }): Promise<UserDto> {
    return prisma.user.create({
      data: {
        email: data.email,
        passwordHash: data.passwordHash,
        firstName: data.firstName,
        lastName: data.lastName,
        role: data.role,
        phone: data.phone,
      },
      select: userSelect,
    });
  }

  async update(id: string, data: UpdateUserInput): Promise<UserDto> {
    return prisma.user.update({
      where: { id },
      data,
      select: userSelect,
    });
  }

  async updateRole(id: string, data: UpdateUserRoleInput): Promise<UserDto> {
    return prisma.user.update({
      where: { id },
      data: { role: data.role },
      select: userSelect,
    });
  }

  /**
   * Soft delete — sets deletedAt timestamp.
   */
  async softDelete(id: string): Promise<void> {
    await prisma.user.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });
  }

  /**
   * Hard delete — permanently removes the user (SUPER_ADMIN only).
   */
  async hardDelete(id: string): Promise<void> {
    await prisma.user.delete({ where: { id } });
  }

  async exists(id: string): Promise<boolean> {
    const count = await prisma.user.count({ where: { id, deletedAt: null } });
    return count > 0;
  }

  async countByRole(): Promise<Record<string, number>> {
    const result = await prisma.user.groupBy({
      by: ['role'],
      where: { deletedAt: null },
      _count: { role: true },
    });
    return Object.fromEntries(result.map((r) => [r.role, r._count.role]));
  }
}

export const usersRepository = new UsersRepository();
