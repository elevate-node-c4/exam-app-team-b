import { Router } from "express";
import { authJwt } from "../../common/middlewares/auth-jwt";
import { requireRole } from "../../common/middlewares/require-role";
import { validateRequest } from "../../common/middlewares/validate-request";
import { createDashboardController } from "./dashboard.controller";
import { analyticsParamsSchema, historyQuerySchema } from "./dashboard.dto";
import { DashboardService } from "./dashboard.service";

export const dashboardRouter = Router();

const controller = createDashboardController(new DashboardService());

dashboardRouter.get(
  "/dashboard/me",
  authJwt,
  requireRole("student"),
  controller.getMyDashboard,
);

dashboardRouter.get(
  "/dashboard/history",
  authJwt,
  requireRole("student"),
  validateRequest({ query: historyQuerySchema }),
  controller.getQuizHistory,
);

dashboardRouter.get(
  "/admin/quizzes/:quizId/analytics",
  authJwt,
  requireRole("admin"),
  validateRequest({ params: analyticsParamsSchema }),
  controller.getQuizAnalytics,
);