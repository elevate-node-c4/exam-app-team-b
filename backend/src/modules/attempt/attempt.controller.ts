import type { Request } from "express";
import {
  BadRequestError,
  UnauthorizedError,
} from "../../common/errors/app-error";
import { asyncHandler } from "../../common/middlewares/async-handler";
import { sendSuccess } from "../../common/utils/response-envelope";
import type { SubmitAttemptBodyDto } from "./attempt.dto";
import { AttemptService } from "./attempt.service";

const attemptService = new AttemptService();

function getStudentId(req: Request): string {
  if (!req.user) {
    throw new UnauthorizedError();
  }

  return req.user.id;
}

function getRouteParam(req: Request, name: "quizId" | "attemptId"): string {
  const value = req.params[name];
  if (!value) {
    throw new BadRequestError(
      `Route parameter ${name} is required`,
      "INVALID_ROUTE_PARAM",
    );
  }

  return value;
}

// ================== startAttempt ==================
export const startAttemptController = asyncHandler(
  async (req, res): Promise<void> => {
    const result = await attemptService.startAttempt(
      getStudentId(req),
      getRouteParam(req, "quizId"),
    );

    sendSuccess(res, 201, result);
  },
);

// ================== submitAttempt ==================
export const submitAttemptController = asyncHandler(
  async (req, res): Promise<void> => {
    const body = req.body as SubmitAttemptBodyDto;
    const result = await attemptService.submitAttempt(
      getStudentId(req),
      getRouteParam(req, "attemptId"),
      body.answers,
    );

    sendSuccess(res, 200, result);
  },
);

// ================== getAttemptReview ==================
export const getAttemptReviewController = asyncHandler(
  async (req, res): Promise<void> => {
    const result = await attemptService.getAttemptReview(
      getStudentId(req),
      getRouteParam(req, "attemptId"),
    );

    sendSuccess(res, 200, result);
  },
);
