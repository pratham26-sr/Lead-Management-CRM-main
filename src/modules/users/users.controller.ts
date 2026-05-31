import { Request, Response } from 'express';

import { asyncHandler } from '../../core/utils/asyncHandler';
import { sendSuccess, sendCreated, sendPaginated, sendNoContent } from '../../core/utils/response';
import { usersService } from './users.service';

export class UsersController {
  /**
   * GET /users
   */
  list = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const result = await usersService.listUsers(req.query as never);
    sendPaginated(res, result.data, result.meta, 'Users retrieved');
  });

  /**
   * GET /users/stats
   */
  getStats = asyncHandler(async (_req: Request, res: Response): Promise<void> => {
    const stats = await usersService.getUserStats();
    sendSuccess(res, stats, 'User statistics retrieved');
  });

  /**
   * GET /users/:id
   */
  getById = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const user = await usersService.getUserById(req.params.id);
    sendSuccess(res, user, 'User retrieved');
  });

  /**
   * POST /users
   */
  create = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const user = await usersService.createUser(req.body, req.user!.role);
    sendCreated(res, user, 'User created successfully');
  });

  /**
   * PATCH /users/:id
   */
  update = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const user = await usersService.updateUser(
      req.params.id,
      req.body,
      req.user!.id,
      req.user!.role,
    );
    sendSuccess(res, user, 'User updated successfully');
  });

  /**
   * PATCH /users/:id/role
   */
  updateRole = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    const user = await usersService.updateUserRole(req.params.id, req.body, req.user!.id);
    sendSuccess(res, user, 'User role updated successfully');
  });

  /**
   * DELETE /users/:id
   */
  delete = asyncHandler(async (req: Request, res: Response): Promise<void> => {
    await usersService.deleteUser(req.params.id, req.user!.id, req.user!.role);
    sendNoContent(res);
  });
}

export const usersController = new UsersController();
