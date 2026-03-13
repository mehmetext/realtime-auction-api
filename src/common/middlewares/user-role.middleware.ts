import { NextFunction, Request, Response } from 'express';
import { UserRole } from '../../modules/user/user.entity';
import { ForbiddenError } from '../errors';

export const userRoleMiddleware =
  (role: UserRole) => (req: Request, res: Response, next: NextFunction) => {
    const { user } = req;
    if (user?.role !== role) {
      throw new ForbiddenError();
    }
    next();
  };
