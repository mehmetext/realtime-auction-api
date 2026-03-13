import { NextFunction, Request, Response } from 'express';
import { ZodError, ZodObject } from 'zod';
import { BaseResponse } from '../../core/base-response';

export const validate =
  (schema: ZodObject<any>) => (req: Request, res: Response, next: NextFunction) => {
    try {
      schema.parse({
        body: req.body,
        query: req.query,
        params: req.params,
      });
      next();
    } catch (error) {
      if (error instanceof ZodError) {
        const data = {
          message: error.issues.map((e) => e.message).join(', '),
        };

        return new BaseResponse(res).badRequest(data);
      }

      const data = {
        message: 'Internal Server Error',
      };

      return new BaseResponse(res).internalServerError(data);
    }
  };
