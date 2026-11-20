import { Router } from "express";
import { authJwt } from "../../common/middlewares/auth-jwt";
import { requireRole } from "../../common/middlewares/require-role";
import { validateRequest } from "../../common/middlewares/validate-request";
import {
  attemptIdParamsSchema,
  quizIdParamsSchema,
  submitAttemptBodySchema,
} from "./attempt.dto";
import {
  getAttemptReviewController,
  startAttemptController,
  submitAttemptController,
} from "./attempt.controller";

export const attemptRouter = Router();

// ================== startAttempt ==================
attemptRouter.post(
  "/quizzes/:quizId/attempts",
  authJwt,
  requireRole("student"),
  validateRequest({ params: quizIdParamsSchema }),
  startAttemptController,
);

// ================== submitAttempt ==================
attemptRouter.post(
  "/attempts/:attemptId/submit",
  authJwt,
  requireRole("student"),
  validateRequest({
    params: attemptIdParamsSchema,
    body: submitAttemptBodySchema,
  }),
  submitAttemptController,
);

// ================== getAttemptReview ==================
attemptRouter.get(
  "/attempts/:attemptId/review",
  authJwt,
  requireRole("student"),
  validateRequest({ params: attemptIdParamsSchema }),
  getAttemptReviewController,
);
