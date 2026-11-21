import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";
import { env } from "../../config/env";
import { ROLES } from "../../modules/auth/auth.model";
import { UnauthorizedError } from "../errors/app-error";
import { asyncHandler } from "./async-handler";
import { authRepository } from "../../modules/auth/auth.repository";

const accessTokenPayloadSchema = z.object({
  sub: z.string().min(1),
  role: z.enum(ROLES),
  tokenVersion: z.number().int().nonnegative(),
});

function extractAccessToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const token = authHeader.slice("Bearer ".length).trim();
    return token.length > 0 ? token : null;
  }

  const cookies: unknown = req.cookies;
  if (
    typeof cookies === "object" &&
    cookies !== null &&
    "accessToken" in cookies &&
    typeof cookies.accessToken === "string" &&
    cookies.accessToken.length > 0
  ) {
    return cookies.accessToken;
  }

  return null;
}

export const authJwt = asyncHandler(
  async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    const token = extractAccessToken(req);
    if (!token) {
      throw new UnauthorizedError("Access token is missing", "MISSING_TOKEN");
    }

    let decoded: unknown;
    try {
      decoded = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
    } catch {
      throw new UnauthorizedError(
        "Invalid or expired access token",
        "INVALID_TOKEN",
      );
    }

    const parsedPayload = accessTokenPayloadSchema.safeParse(decoded);
    if (!parsedPayload.success) {
      throw new UnauthorizedError(
        "Invalid access token payload",
        "INVALID_TOKEN",
      );
    }

    const user = await authRepository.findById(parsedPayload.data.sub);
    if (!user || user.tokenVersion !== parsedPayload.data.tokenVersion) {
      throw new UnauthorizedError("Session has been revoked", "TOKEN_REVOKED");
    }

    req.user = {
      id: user.id,
      email: user.email,
      role: user.role,
      tokenVersion: user.tokenVersion,
    };

    next();
  },
);
