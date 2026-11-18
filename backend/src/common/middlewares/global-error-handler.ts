import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { env } from "../../config/env";
import {
  AppError,
  NotFoundError,
  type ValidationErrorDetail,
} from "../errors/app-error";

interface ErrorResponsePayload {
  success: false;
  error: {
    code: string;
    message: string;
    details?: readonly ValidationErrorDetail[] | undefined;
    stack?: string | undefined;
  };
}

// i donot know what is this
function isMalformedJsonError(err: unknown): boolean {
  return err instanceof SyntaxError && "status" in err && err.status === 400;
}

export function notFoundHandler(
  req: Request,
  _res: Response,
  next: NextFunction,
): void {
  next(
    new NotFoundError(
      `Route ${req.method} ${req.originalUrl} not found`,
      "ROUTE_NOT_FOUND",
    ),
  );
}

export function globalErrorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    const payload: ErrorResponsePayload = {
      success: false,
      error: {
        code: err.code,
        message: err.message,
        ...(err.details && err.details.length > 0
          ? { details: err.details }
          : {}),
      },
    };
    res.status(err.statusCode).json(payload);
    return;
  }

  if (err instanceof ZodError) {
    const details: ValidationErrorDetail[] = err.issues.map((issue) => ({
      field: issue.path.join(".") || "input",
      message: issue.message,
    }));
    res.status(400).json({
      success: false,
      error: {
        code: "VALIDATION_ERROR",
        message: "Request validation failed",
        details,
      },
    } satisfies ErrorResponsePayload);
    return;
  }

  // i donot know
  if (isMalformedJsonError(err)) {
    res.status(400).json({
      success: false,
      error: {
        code: "INVALID_JSON",
        message: "Malformed JSON request body",
      },
    } satisfies ErrorResponsePayload);
    return;
  }

  console.error(
    `[UnhandledError] ${req.method} ${req.originalUrl}`,
    err instanceof Error ? (err.stack ?? err.message) : err,
  );

  const responseBody: ErrorResponsePayload = {
    success: false,
    error: {
      code: "INTERNAL_ERROR",
      message: "Internal server error",
      ...(env.NODE_ENV !== "production" && err instanceof Error
        ? { stack: err.stack }
        : {}),
    },
  };

  res.status(500).json(responseBody);
}
