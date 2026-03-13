import { NextFunction, Request, Response } from 'express';
import jwt, { JsonWebTokenError } from 'jsonwebtoken';
import { ENV } from '../../core/env';
import { UnauthorizedError } from '../errors';

export const authenticate = (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];
    if (!token) {
      return new UnauthorizedError();
    }

    const decoded = jwt.verify(token, ENV.JWT_ACCESS_TOKEN_SECRET) as { sub: string };

    if (!decoded) {
      return new UnauthorizedError();
    }

    req.user = { id: decoded.sub };

    next();
  } catch (error) {
    if (error instanceof JsonWebTokenError) {
      throw new UnauthorizedError();
    }

    throw error;
  }
};
