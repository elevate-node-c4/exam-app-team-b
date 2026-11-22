import type { Request, RequestHandler } from "express";
import { BadRequestError, UnauthorizedError } from "../../common/errors/app-error";
import { asyncHandler } from "../../common/middlewares/async-handler";
import { sendSuccess } from "../../common/utils/response-envelope";
import type { HistoryQueryDto } from "./dashboard.dto";
import type { DashboardService } from "./dashboard.service";

export type DashboardServicePort = Pick<
  DashboardService,
  "getStudentDashboard" | "getQuizHistory" | "getQuizAnalytics"
>;

function getStudentId(req: Request): string {
  if (!req.user) {
    throw new UnauthorizedError();
  }
  return req.user.id;
}

function getQuizId(req: Request): string {
  const quizId = req.params.quizId;
  if (!quizId) {
    throw new BadRequestError("Route parameter quizId is required", "INVALID_ROUTE_PARAM");
  }
  return quizId;
}

export function createDashboardController(service: DashboardServicePort): {
  getMyDashboard: RequestHandler;
  getQuizHistory: RequestHandler;
  getQuizAnalytics: RequestHandler;
} {
  return {
    getMyDashboard: asyncHandler(async (req, res): Promise<void> => {
      const result = await service.getStudentDashboard(getStudentId(req));
      sendSuccess(res, 200, result);
    }),

    getQuizHistory: asyncHandler(async (req, res): Promise<void> => {
      const query = req.query as unknown as HistoryQueryDto;
      const result = await service.getQuizHistory(getStudentId(req), {
        page: query.page,
        limit: query.limit,
      });
      sendSuccess(res, 200, result.items, {
        page: result.page,
        limit: result.limit,
        total: result.total,
        totalPages: result.totalPages,
      });
    }),

    getQuizAnalytics: asyncHandler(async (req, res): Promise<void> => {
      const result = await service.getQuizAnalytics(getQuizId(req));
      sendSuccess(res, 200, result);
    }),
  };
}