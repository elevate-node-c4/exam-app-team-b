import { NotFoundError } from "../../common/errors/app-error";
import type { AnalyticsRunner } from "../../common/workers/worker-manager";
import type { QuizHistoryItem } from "./dashboard.model";
import type { DashboardRepository } from "./dashboard.repository";
import { DashboardService } from "./dashboard.service";

const STUDENT_ID = "64b000000000000000000001";
const QUIZ_ID = "64b000000000000000000002";

function makeRepo(): jest.Mocked<DashboardRepository> {
  return {
    findProfile: jest.fn(),
    aggregateStudentKpis: jest.fn(),
    findHistoryPage: jest.fn(),
    findQuizSummary: jest.fn(),
    findSubmittedAttemptsForAnalytics: jest.fn(),
  };
}

function makeHistoryItem(overrides: Partial<QuizHistoryItem> = {}): QuizHistoryItem {
  return {
    attemptId: "a1",
    quizId: QUIZ_ID,
    quizTitle: "HTML",
    quizImageUrl: "https://example.com/html.png",
    questionsCount: 20,
    durationMinutes: 15,
    correctCount: 18,
    scorePercentage: 90,
    passed: true,
    timeSpentSeconds: 720,
    submittedAt: new Date("2026-01-02T10:00:00Z"),
    ...overrides,
  };
}

describe("DashboardService", () => {
  let repo: jest.Mocked<DashboardRepository>;
  let workers: { run: jest.Mock };
  let service: DashboardService;

  beforeEach(() => {
    repo = makeRepo();
    workers = { run: jest.fn() };
    service = new DashboardService(repo, workers as unknown as AnalyticsRunner);
  });

  describe("getStudentDashboard", () => {
    const profile = { firstName: "Ali", lastName: "Hassan", avatarUrl: null };

    it("returns the profile together with the aggregated KPIs", async () => {
      repo.findProfile.mockResolvedValue(profile);
      repo.aggregateStudentKpis.mockResolvedValue({
        quizzesPassed: 27,
        fastestTimeSeconds: 780,
        totalCorrectAnswers: 200,
      });

      await expect(service.getStudentDashboard(STUDENT_ID)).resolves.toEqual({
        profile,
        quizzesPassed: 27,
        fastestTimeSeconds: 780,
        totalCorrectAnswers: 200,
      });
      expect(repo.aggregateStudentKpis).toHaveBeenCalledWith(STUDENT_ID);
    });

    it("BR-16: fastestTimeSeconds is null when the student passed nothing, but correct answers still sum", async () => {
      repo.findProfile.mockResolvedValue(profile);
      repo.aggregateStudentKpis.mockResolvedValue({
        quizzesPassed: 0,
        fastestTimeSeconds: null,
        totalCorrectAnswers: 14,
      });

      const result = await service.getStudentDashboard(STUDENT_ID);

      expect(result.quizzesPassed).toBe(0);
      expect(result.fastestTimeSeconds).toBeNull();
      expect(result.totalCorrectAnswers).toBe(14);
    });

    it("returns zeros / null for a brand-new student (empty aggregation)", async () => {
      repo.findProfile.mockResolvedValue(profile);
      repo.aggregateStudentKpis.mockResolvedValue(null);

      const result = await service.getStudentDashboard(STUDENT_ID);

      expect(result).toMatchObject({
        quizzesPassed: 0,
        fastestTimeSeconds: null,
        totalCorrectAnswers: 0,
      });
    });

    it("throws 404 USER_NOT_FOUND when the profile does not exist", async () => {
      repo.findProfile.mockResolvedValue(null);
      repo.aggregateStudentKpis.mockResolvedValue(null);

      await expect(service.getStudentDashboard(STUDENT_ID)).rejects.toMatchObject({
        statusCode: 404,
        code: "USER_NOT_FOUND",
      });
    });
  });

  describe("getQuizHistory", () => {
    it("computes skip from page/limit and builds pagination data", async () => {
      const items = [makeHistoryItem()];
      repo.findHistoryPage.mockResolvedValue({ items, total: 25 });

      const result = await service.getQuizHistory(STUDENT_ID, { page: 3, limit: 10 });

      expect(repo.findHistoryPage).toHaveBeenCalledWith(STUDENT_ID, 20, 10);
      expect(result).toEqual({ items, page: 3, limit: 10, total: 25, totalPages: 3 });
    });

    it("keeps the repository order (submittedAt desc) untouched", async () => {
      const newer = makeHistoryItem({ attemptId: "new", submittedAt: new Date("2026-02-01") });
      const older = makeHistoryItem({ attemptId: "old", submittedAt: new Date("2026-01-01") });
      repo.findHistoryPage.mockResolvedValue({ items: [newer, older], total: 2 });

      const result = await service.getQuizHistory(STUDENT_ID, { page: 1, limit: 10 });

      expect(result.items.map((i) => i.attemptId)).toEqual(["new", "old"]);
    });

    it("includes EXPIRED attempts as returned by the repository", async () => {
      const expired = makeHistoryItem({ passed: false, scorePercentage: 0, timeSpentSeconds: 0 });
      repo.findHistoryPage.mockResolvedValue({ items: [expired], total: 1 });

      const result = await service.getQuizHistory(STUDENT_ID, { page: 1, limit: 10 });

      expect(result.items[0]?.passed).toBe(false);
    });

    it("returns an empty page with totalPages 0", async () => {
      repo.findHistoryPage.mockResolvedValue({ items: [], total: 0 });

      const result = await service.getQuizHistory(STUDENT_ID, { page: 1, limit: 10 });

      expect(result).toEqual({ items: [], page: 1, limit: 10, total: 0, totalPages: 0 });
    });
  });

  describe("getQuizAnalytics", () => {
    it("throws 404 QUIZ_NOT_FOUND and never touches the worker", async () => {
      repo.findQuizSummary.mockResolvedValue(null);

      await expect(service.getQuizAnalytics(QUIZ_ID)).rejects.toBeInstanceOf(NotFoundError);
      expect(workers.run).not.toHaveBeenCalled();
    });

    it("offloads the computation to the worker and merges the quiz info", async () => {
      const attempts = [
        {
          scorePercentage: 80,
          passed: true,
          timeSpentSeconds: 600,
          answers: [],
          questions: [],
        },
      ];
      repo.findQuizSummary.mockResolvedValue({ id: QUIZ_ID, title: "HTML" });
      repo.findSubmittedAttemptsForAnalytics.mockResolvedValue(attempts);
      workers.run.mockResolvedValue({ attemptsCount: 1, passRate: 1 });

      const result = await service.getQuizAnalytics(QUIZ_ID);

      expect(workers.run).toHaveBeenCalledWith("QUIZ_ANALYTICS", { attempts });
      expect(result).toEqual({
        quizId: QUIZ_ID,
        quizTitle: "HTML",
        attemptsCount: 1,
        passRate: 1,
      });
    });

    it("propagates a worker failure (crash / timeout) to the error handler", async () => {
      repo.findQuizSummary.mockResolvedValue({ id: QUIZ_ID, title: "HTML" });
      repo.findSubmittedAttemptsForAnalytics.mockResolvedValue([]);
      workers.run.mockRejectedValue(new Error("worker down"));

      await expect(service.getQuizAnalytics(QUIZ_ID)).rejects.toThrow("worker down");
    });
  });
});