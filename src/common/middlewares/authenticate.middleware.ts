import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { ENV } from '../../core/env';

export const authenticate = (req: Request, res: Response, next: NextFunction) => {
  const token = req.headers.authorization?.split(' ')[1];
  if (!token) {
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }
  const decoded = jwt.verify(token, ENV.JWT_ACCESS_TOKEN_SECRET) as { sub: string };

  if (!decoded) {
    return res.status(401).json({ success: false, message: 'Unauthorized' });
  }

  req.user = { id: decoded.sub };

  next();
};
