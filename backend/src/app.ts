import cookieParser from "cookie-parser";
import cors from "cors";
import express, { Router } from "express";
import helmet from "helmet";
import quizRouter from "./modules/quiz/quiz.routes";
import {
  globalErrorHandler,
  notFoundHandler,
} from "./common/middlewares/global-error-handler";
import { env } from "./config/env";

import { healthRouter } from "./common/telemetry/health.routes";
import { authRouter } from "./modules/auth/auth.routes";
import { attemptRouter } from "./modules/attempt/attempt.routes";
import  diplomaRouter  from "./modules/diploma/diploma.route";
import { dashboardRouter } from "./modules/dashboard/dashboard.routes";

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

  const apiV1Router = Router();

  apiV1Router.use("/health", healthRouter);
  apiV1Router.use("/auth", authRouter);
  apiV1Router.use("/", quizRouter);
  apiV1Router.use(attemptRouter);
  apiV1Router.use(dashboardRouter);
  apiV1Router.use("/diplomas", diplomaRouter);
  app.use("/api/v1", apiV1Router);

  app.use(notFoundHandler);
  app.use(globalErrorHandler);

  return app;
}
