import { NextFunction, Request, Response } from 'express';
import { BaseResponse } from '../../core/base-response';
import { AppError } from '../errors';

export const errorMiddleware = (err: Error, req: Request, res: Response, next: NextFunction) => {
  if (err instanceof AppError) {
    const data = {
      message: err.message,
    };

    return new BaseResponse(res).send(err.statusCode, 'error', data);
  }

  console.error(err);

  const data = {
    message: 'Internal Server Error',
  };

  return new BaseResponse(res).send(500, 'error', data);
};
