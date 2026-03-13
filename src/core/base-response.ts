import { Response } from 'express';

type StatusType = 'success' | 'error';

export class BaseResponse {
  constructor(private readonly res: Response) {}

  send<T>(statusCode: number, status: StatusType, data: T) {
    return this.res.status(statusCode).json({
      success: status === 'success',
      data,
      timestamp: new Date().toISOString(),
    });
  }

  ok<T>(data: T) {
    return this.send(200, 'success', data);
  }

  created<T>(data: T) {
    return this.send(201, 'success', data);
  }

  badRequest<T>(data: T) {
    return this.send(400, 'error', data);
  }

  notFound<T>(data: T) {
    return this.send(404, 'error', data);
  }

  internalServerError<T>(data: T) {
    return this.send(500, 'error', data);
  }

  unauthorized<T>(data: T) {
    return this.send(401, 'error', data);
  }

  forbidden<T>(data: T) {
    return this.send(403, 'error', data);
  }

  noContent() {
    return this.res.status(204).send();
  }

  badGateway<T>(data: T) {
    return this.send(502, 'error', data);
  }

  serviceUnavailable<T>(data: T) {
    return this.send(503, 'error', data);
  }

  gatewayTimeout<T>(data: T) {
    return this.send(504, 'error', data);
  }

  notImplemented<T>(data: T) {
    return this.send(501, 'error', data);
  }
}
