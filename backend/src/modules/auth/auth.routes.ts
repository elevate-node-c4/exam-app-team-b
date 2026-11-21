import { Router } from "express";
import { validateRequest } from "../../common/middlewares/validate-request";
import {
  forgotPassword,
  getMe,
  login,
  logout,
  register,
  resetPassword,
  verifyResetCode,
} from "./auth.controller";
import {
  forgotPasswordBodySchema,
  loginBodySchema,
  registerBodySchema,
  resetPasswordBodySchema,
  verifyResetCodeBodySchema,
} from "./auth.dto";
import { authJwt } from "../../common/middlewares/auth-jwt";
import {
  forgotPasswordRateLimiter,
  loginRateLimiter,
  registerRateLimiter,
  resetPasswordRateLimiter,
  verifyResetCodeRateLimiter,
} from "./auth.rate.limiter";
export const authRouter = Router();

authRouter.get("/me", authJwt, getMe);
authRouter.post("/logout", authJwt, logout);

authRouter.post(
  "/register",
  registerRateLimiter,
  validateRequest({ body: registerBodySchema }),
  register,
);

authRouter.post(
  "/login",
  loginRateLimiter,
  validateRequest({ body: loginBodySchema }),
  login,
);

authRouter.post(
  "/forgot-password",
  forgotPasswordRateLimiter,
  validateRequest({ body: forgotPasswordBodySchema }),
  forgotPassword,
);

authRouter.post(
  "/verify-reset-code",
  verifyResetCodeRateLimiter,
  validateRequest({ body: verifyResetCodeBodySchema }),
  verifyResetCode,
);

authRouter.post(
  "/reset-password",
  resetPasswordRateLimiter,
  validateRequest({ body: resetPasswordBodySchema }),
  resetPassword,
);
