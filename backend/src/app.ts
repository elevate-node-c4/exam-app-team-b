import cookieParser from "cookie-parser";
import cors from "cors";
import express, { Router } from "express";
import rateLimit from "express-rate-limit";
import helmet from "helmet";
import {
  globalErrorHandler,
  notFoundHandler,
} from "./common/middlewares/global-error-handler";
import { healthRouter } from "./common/telemetry/health.routes";
import  diplomaRouter  from "./modules/diploma/diploma.route";
import { env } from "./config/env";

const AUTH_RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const AUTH_RATE_LIMIT_MAX_REQUESTS = 100;

export function createApp(): express.Express {
  const app = express();

  app.use(helmet());
  app.use(
    cors({
      origin: env.CLIENT_ORIGIN,
      credentials: true,
    }),
  );
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());

  const authRateLimiter = rateLimit({
    windowMs: AUTH_RATE_LIMIT_WINDOW_MS,
    max: AUTH_RATE_LIMIT_MAX_REQUESTS,
    standardHeaders: true,
    legacyHeaders: false,
    message: {
      success: false,
      error: {
        code: "TOO_MANY_REQUESTS",
        message: "Too many authentication requests. Please try again later.",
      },
    },
  });

  const apiV1Router = Router();
  apiV1Router.use("/health", healthRouter);
  apiV1Router.use("/auth", authRateLimiter);
  apiV1Router.use("/diplomas", diplomaRouter);

  app.use("/api/v1", apiV1Router);
  app.use(notFoundHandler);
  app.use(globalErrorHandler);

  return app;
}
