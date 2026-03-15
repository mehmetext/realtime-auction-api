import { NextFunction, Request, Response } from 'express';
import jwt, { JsonWebTokenError } from 'jsonwebtoken';
import { ENV } from '../../core/env';
import { redis } from '../../core/redis';
import { UserRole } from '../../modules/user/user.entity';
import { UnauthorizedError } from '../errors';

export const authenticate = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.headers.authorization?.split(' ')[1];

    if (!token) {
      throw new UnauthorizedError();
    }

    const decoded = jwt.verify(token, ENV.JWT_ACCESS_TOKEN_SECRET) as {
      sub: string;
    };

    if (!decoded) {
      throw new UnauthorizedError();
    }

    const userFromRedis = await redis.hgetall(`user:${decoded.sub}`);

    if (!userFromRedis || Object.keys(userFromRedis).length === 0) {
      throw new UnauthorizedError();
    }

    req.user = {
      id: decoded.sub,
      role: userFromRedis.role as UserRole,
      email: userFromRedis.email as string,
      balance: Number(userFromRedis.balance),
      createdAt: new Date(userFromRedis.createdAt as string),
      updatedAt: new Date(userFromRedis.updatedAt as string),
    };

    next();
  } catch (error) {
    if (error instanceof JsonWebTokenError) {
      throw new UnauthorizedError();
    }

    throw error;
  }
};
