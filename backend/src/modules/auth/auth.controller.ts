import type { CookieOptions, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { asyncHandler } from "../../common/middlewares/async-handler";
import { sendSuccess } from "../../common/utils/response-envelope";
import { env } from "../../config/env";
import type {
  ForgotPasswordBodyDto,
  LoginBodyDto,
  RegisterBodyDto,
  ResetPasswordBodyDto,
  VerifyResetCodeBodyDto,
} from "./auth.dto";
import { authService } from "./auth.service";
import { UnauthorizedError } from "../../common/errors/app-error";
export const ACCESS_TOKEN_COOKIE = "accessToken";

/** Remaining lifetime of a signed token, so the cookie dies with the JWT. */
function getTokenMaxAgeMs(token: string): number {
  const payload = jwt.decode(token);
  if (
    payload &&
    typeof payload === "object" &&
    typeof payload.exp === "number"
  ) {
    return Math.max(payload.exp * 1000 - Date.now(), 0);
  }
  return 0;
}

/** Same base options for set AND clear (logout must reuse this). */
export const baseCookieOptions: CookieOptions = {
  httpOnly: true,
  secure: env.NODE_ENV === "production",
  sameSite: "lax",
  path: "/",
};

export const register = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const body = req.body as RegisterBodyDto;
    const result = await authService.register(body);

    res.cookie(ACCESS_TOKEN_COOKIE, result.accessToken, {
      ...baseCookieOptions,
      maxAge: getTokenMaxAgeMs(result.accessToken),
    });
    sendSuccess(res, 201, result);
  },
);

export const login = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const body = req.body as LoginBodyDto;
    const result = await authService.login(body);

    res.cookie(ACCESS_TOKEN_COOKIE, result.accessToken, {
      ...baseCookieOptions,
      maxAge: getTokenMaxAgeMs(result.accessToken),
    });
    sendSuccess(res, 200, result);
  },
);

export const getMe = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError("Authentication required", "UNAUTHORIZED");
    }
    const user = await authService.getMe(req.user.id);
    sendSuccess(res, 200, { user });
  },
);

export const logout = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    if (!req.user) {
      throw new UnauthorizedError("Authentication required", "UNAUTHORIZED");
    }
    await authService.logout(req.user.id);
    // Must pass the exact same baseCookieOptions as res.cookie(), or the browser keeps the cookie.
    res.clearCookie(ACCESS_TOKEN_COOKIE, baseCookieOptions);
    sendSuccess(res, 200, { message: "Logged out successfully" });
  },
);

export const forgotPassword = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const body = req.body as ForgotPasswordBodyDto;
    const result = await authService.forgotPassword(body);
    sendSuccess(res, 200, result);
  },
);

export const verifyResetCode = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const body = req.body as VerifyResetCodeBodyDto;
    const result = await authService.verifyResetCode(body);
    sendSuccess(res, 200, result);
  },
);

export const resetPassword = asyncHandler(
  async (req: Request, res: Response): Promise<void> => {
    const body = req.body as ResetPasswordBodyDto;
    const result = await authService.resetPassword(body);
    res.clearCookie(ACCESS_TOKEN_COOKIE, baseCookieOptions);
    sendSuccess(res, 200, result);
  },
);
