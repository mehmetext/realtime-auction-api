import { NextFunction, Request, Response } from 'express';
import { BaseResponse } from '../../core/base-response';
import { ENV } from '../../core/env';
import { AppError } from '../errors';

export const errorMiddleware = (err: Error, req: Request, res: Response, next: NextFunction) => {
  if (err instanceof AppError) {
    const data = {
      message: err.message,
      stack: ENV.NODE_ENV === 'development' ? err.stack : undefined,
    };

    return new BaseResponse(res).send(err.statusCode, 'error', data);
  }

  console.error(err);

  const data = {
    message: 'Internal Server Error',
    stack: ENV.NODE_ENV === 'development' ? err.stack : undefined,
  };

  return new BaseResponse(res).send(500, 'error', data);
};
