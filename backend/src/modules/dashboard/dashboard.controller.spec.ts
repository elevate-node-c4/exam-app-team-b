import type { NextFunction, Request, Response } from "express";
import { NotFoundError, UnauthorizedError } from "../../common/errors/app-error";
import {
  createDashboardController,
  type DashboardServicePort,
} from "./dashboard.controller";

// asyncHandler returns void, so we wait for the pending promise chain manually
const flush = (): Promise<void> => new Promise((resolve) => setImmediate(resolve));

describe("dashboard controller", () => {
  let service: { [K in keyof DashboardServicePort]: jest.Mock };
  let controller: ReturnType<typeof createDashboardController>;
  let res: Response;
  let next: jest.Mock;

  const body = (): Record<string, unknown> =>
    (res.json as jest.Mock).mock.calls[0]?.[0] as Record<string, unknown>;

  const makeReq = (overrides: Partial<Request> = {}): Request =>
    ({
      user: { id: "u1", email: "a@b.c", role: "student", tokenVersion: 0 },
      params: {},
      query: {},
      ...overrides,
    }) as unknown as Request;

  beforeEach(() => {
    service = {
      getStudentDashboard: jest.fn(),
      getQuizHistory: jest.fn(),
      getQuizAnalytics: jest.fn(),
    };
    controller = createDashboardController(service as unknown as DashboardServicePort);
    res = { status: jest.fn().mockReturnThis(), json: jest.fn().mockReturnThis() } as unknown as Response;
    next = jest.fn();
  });

  describe("getMyDashboard", () => {
    it("responds 200 with the canonical envelope (no meta)", async () => {
      const dashboard = { profile: {}, quizzesPassed: 1, fastestTimeSeconds: null, totalCorrectAnswers: 3 };
      service.getStudentDashboard.mockResolvedValue(dashboard);

      controller.getMyDashboard(makeReq(), res, next as NextFunction);
      await flush();

      expect(service.getStudentDashboard).toHaveBeenCalledWith("u1");
      expect(res.status).toHaveBeenCalledWith(200);
      expect(body()).toEqual({ success: true, data: dashboard });
    });

    it("delegates service errors to next(err)", async () => {
      const error = new NotFoundError("User not found", "USER_NOT_FOUND");
      service.getStudentDashboard.mockRejectedValue(error);

      controller.getMyDashboard(makeReq(), res, next as NextFunction);
      await flush();

      expect(next).toHaveBeenCalledWith(error);
      expect(res.json).not.toHaveBeenCalled();
    });

    it("calls next(UnauthorizedError) when req.user is missing", async () => {
      controller.getMyDashboard(makeReq({ user: undefined }), res, next as NextFunction);
      await flush();

      expect(next).toHaveBeenCalledWith(expect.any(UnauthorizedError));
    });
  });

  describe("getQuizHistory", () => {
    it("responds 200 with items in data and pagination in meta", async () => {
      service.getQuizHistory.mockResolvedValue({
        items: [{ attemptId: "a1" }],
        page: 2,
        limit: 5,
        total: 11,
        totalPages: 3,
      });

      controller.getQuizHistory(
        makeReq({ query: { page: 2, limit: 5 } as unknown as Request["query"] }),
        res,
        next as NextFunction,
      );
      await flush();

      expect(service.getQuizHistory).toHaveBeenCalledWith("u1", { page: 2, limit: 5 });
      expect(res.status).toHaveBeenCalledWith(200);
      expect(body()).toEqual({
        success: true,
        data: [{ attemptId: "a1" }],
        meta: { page: 2, limit: 5, total: 11, totalPages: 3 },
      });
    });

    it("delegates service errors to next(err)", async () => {
      const error = new Error("db down");
      service.getQuizHistory.mockRejectedValue(error);

      controller.getQuizHistory(
        makeReq({ query: { page: 1, limit: 10 } as unknown as Request["query"] }),
        res,
        next as NextFunction,
      );
      await flush();

      expect(next).toHaveBeenCalledWith(error);
    });
  });

  describe("getQuizAnalytics", () => {
    it("responds 200 with the analytics payload", async () => {
      service.getQuizAnalytics.mockResolvedValue({ quizId: "q1", attemptsCount: 4 });

      controller.getQuizAnalytics(
        makeReq({ params: { quizId: "q1" } }),
        res,
        next as NextFunction,
      );
      await flush();

      expect(service.getQuizAnalytics).toHaveBeenCalledWith("q1");
      expect(res.status).toHaveBeenCalledWith(200);
      expect(body()).toEqual({ success: true, data: { quizId: "q1", attemptsCount: 4 } });
    });

    it("delegates worker failures to next(err) so they become a 500 envelope", async () => {
      const error = new Error("worker crashed");
      service.getQuizAnalytics.mockRejectedValue(error);

      controller.getQuizAnalytics(
        makeReq({ params: { quizId: "q1" } }),
        res,
        next as NextFunction,
      );
      await flush();

      expect(next).toHaveBeenCalledWith(error);
    });
  });
});