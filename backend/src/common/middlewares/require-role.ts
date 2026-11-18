import type { NextFunction, Request, RequestHandler, Response } from "express";
import type { Role } from "../../modules/auth/auth.model";
import { ForbiddenError, UnauthorizedError } from "../errors/app-error";

export function requireRole(...allowedRoles: readonly Role[]): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new UnauthorizedError("Authentication required", "UNAUTHORIZED"));
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      next(new ForbiddenError("Insufficient permissions", "FORBIDDEN"));
      return;
    }

    next();
  };
}
