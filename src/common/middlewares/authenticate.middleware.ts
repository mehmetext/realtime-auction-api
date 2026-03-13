import { NextFunction, Request, Response } from 'express';
import jwt, { JsonWebTokenError } from 'jsonwebtoken';
import { ENV } from '../../core/env';
import { UserRole } from '../../modules/user/user.entity';
import { UnauthorizedError } from '../errors';

export const authenticate = (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      throw new UnauthorizedError();
    }

    const decoded = jwt.verify(token, ENV.JWT_ACCESS_TOKEN_SECRET) as {
      sub: string;
      role: UserRole;
    };

    if (!decoded) {
      throw new UnauthorizedError();
    }

    req.user = { id: decoded.sub, role: decoded.role };

    next();
  } catch (error) {
    if (error instanceof JsonWebTokenError) {
      throw new UnauthorizedError();
    }

    throw error;
  }
};
