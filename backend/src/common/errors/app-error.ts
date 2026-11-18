export interface ValidationErrorDetail {
  field: string;
  message: string;
}

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: readonly ValidationErrorDetail[] | undefined;

  constructor(
    message: string,
    statusCode: number,
    code: string,
    details?: readonly ValidationErrorDetail[],
  ) {
    super(message);
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.name = new.target.name; // I don't know what is this AI generated
    Object.setPrototypeOf(this, new.target.prototype); // I don't know what is this it is AI generated
  }
}

/**
 * @description 400 Bad Request general bad request,
 */
export class BadRequestError extends AppError {
  constructor(message: string, code = "BAD_REQUEST") {
    super(message, 400, code);
  }
}

/**
 * @description 400 Bad Request validation error
 */
export class ValidationError extends AppError {
  constructor(
    message = "Request validation failed",
    details: readonly ValidationErrorDetail[] = [],
  ) {
    super(message, 400, "VALIDATION_ERROR", details);
  }
}

/**
 * @description 400 Bad Request expired attempt
 */
export class ExpiredAttempt extends AppError {
  constructor(message: string, details: readonly ValidationErrorDetail[] = []) {
    super(message, 400, "EXPIRED_ATTEMPT", details);
  }
}

/**
 * @description 401 Unauthorized (missing/invalid/revoked JWT)
 */
export class UnauthorizedError extends AppError {
  constructor(message = "Authentication required", code = "UNAUTHORIZED") {
    super(message, 401, code);
  }
}

/**
 * @description Forbidden (insufficient role or unsubmitted review)
 */
export class ForbiddenError extends AppError {
  constructor(message = "Insufficient permissions", code = "FORBIDDEN") {
    super(message, 403, code);
  }
}

/**
 * @description 404 Not Found (missing resource or non-owned resource)
 */
export class NotFoundError extends AppError {
  constructor(message = "Resource not found", code = "NOT_FOUND") {
    super(message, 404, code);
  }
}

/**
 * @description 409 Conflict (duplicate email, already submitted attempt, delete with dependents)
 */
export class ConflictError extends AppError {
  constructor(message: string, code = "CONFLICT") {
    super(message, 409, code);
  }
}

/**
 * @description 429 Too Many Requests (OTP resend cooldown)
 */
export class TooManyRequestsError extends AppError {
  constructor(message: string, code = "TOO_MANY_REQUESTS") {
    super(message, 429, code);
  }
}

/**
 * @description 500 Internal Server Error (unhandled exception — never leak stack trace in production)
 */
export class InternalServerError extends AppError {
  constructor(message = "Internal server error", code = "INTERNAL_ERROR") {
    super(message, 500, code);
  }
}
