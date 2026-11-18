import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { ZodTypeAny } from "zod";
import {
  ValidationError,
  type ValidationErrorDetail,
} from "../errors/app-error";

export interface ValidationSchemas {
  body?: ZodTypeAny;
  params?: ZodTypeAny;
  query?: ZodTypeAny;
}

function collectIssues(
  source: "body" | "params" | "query",
  issues: readonly { path: (string | number)[]; message: string }[],
): ValidationErrorDetail[] {
  return issues.map((issue) => ({
    field: issue.path.length > 0 ? `${source}.${issue.path.join(".")}` : source,
    message: issue.message,
  }));
}

export function validateRequest(schemas: ValidationSchemas): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const details: ValidationErrorDetail[] = [];

    if (schemas.params) {
      const parsedParams = schemas.params.safeParse(req.params);
      if (!parsedParams.success) {
        details.push(...collectIssues("params", parsedParams.error.issues));
      } else if (
        typeof parsedParams.data === "object" &&
        parsedParams.data !== null
      ) {
        for (const key of Object.keys(req.params)) {
          delete req.params[key];
        }
        Object.assign(req.params, parsedParams.data);
      }
    }

    if (schemas.query) {
      const parsedQuery = schemas.query.safeParse(req.query);
      if (!parsedQuery.success) {
        details.push(...collectIssues("query", parsedQuery.error.issues));
      } else if (
        typeof parsedQuery.data === "object" &&
        parsedQuery.data !== null
      ) {
        for (const key of Object.keys(req.query)) {
          delete req.query[key];
        }
        Object.assign(req.query, parsedQuery.data);
      }
    }

    if (schemas.body) {
      const parsedBody = schemas.body.safeParse(req.body);
      if (!parsedBody.success) {
        details.push(...collectIssues("body", parsedBody.error.issues));
      } else {
        req.body = parsedBody.data;
      }
    }

    if (details.length > 0) {
      next(new ValidationError("Request validation failed", details));
      return;
    }

    next();
  };
}
