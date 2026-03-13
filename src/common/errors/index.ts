export class AppError extends Error {
  public readonly statusCode: number;
  public readonly isOperational: boolean;

  constructor(
    message: string,
    statusCode: number,
    isOperational: boolean = true
  ) {
    super(message);
    this.statusCode = statusCode;
    this.isOperational = isOperational;

    Error.captureStackTrace(this, this.constructor);
  }
}

export class NotFoundError extends AppError {
  constructor(message?: string) {
    super(message ?? "Not Found", 404);
  }
}

export class BadRequestError extends AppError {
  constructor(message?: string) {
    super(message ?? "Bad Request", 400);
  }
}

export class UnauthorizedError extends AppError {
  constructor(message?: string) {
    super(message ?? "Unauthorized", 401);
  }
}

export class ForbiddenError extends AppError {
  constructor(message?: string) {
    super(message ?? "Forbidden", 403);
  }
}

export class ConflictError extends AppError {
  constructor(message?: string) {
    super(message ?? "Conflict", 409);
  }
}

export class InternalServerError extends AppError {
  constructor(message?: string) {
    super(message ?? "Internal Server Error", 500, false);
  }
}

export class ServiceUnavailableError extends AppError {
  constructor(message?: string) {
    super(message ?? "Service Unavailable", 503, false);
  }
}

export class UnprocessableEntityError extends AppError {
  constructor(message?: string) {
    super(message ?? "Unprocessable Entity", 422);
  }
}

export class RequestTimeoutError extends AppError {
  constructor(message?: string) {
    super(message ?? "Request Timeout", 408);
  }
}
