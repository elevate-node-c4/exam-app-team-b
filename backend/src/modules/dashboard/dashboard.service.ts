import { NotFoundError } from "../../common/errors/app-error";
import { buildPaginationMeta } from "../../common/utils/pagination";
import type { QuizAnalyticsResult } from "../../common/workers/analytics.compute";
import { analyticsWorkerManager } from "../../common/workers/analytics-worker.manager";
import type { AnalyticsRunner } from "../../common/workers/worker-manager";
import type {
  QuizHistoryPage,
  QuizHistoryQuery,
  StudentDashboard,
} from "./dashboard.model";
import {
  dashboardRepository,
  type DashboardRepository,
} from "./dashboard.repository";

export interface QuizAnalyticsResponse extends QuizAnalyticsResult {
  quizId: string;
  quizTitle: string;
}

export class DashboardService {
  constructor(
    private readonly repository: DashboardRepository = dashboardRepository,
    private readonly workers: AnalyticsRunner = analyticsWorkerManager,
  ) {}

  public async getStudentDashboard(studentId: string): Promise<StudentDashboard> {
    const [profile, kpis] = await Promise.all([
      this.repository.findProfile(studentId),
      this.repository.aggregateStudentKpis(studentId),
    ]);

    if (!profile) {
      throw new NotFoundError("User not found", "USER_NOT_FOUND");
    }

    // No attempts at all => aggregation returns nothing => safe defaults (BR-16)
    return {
      profile,
      quizzesPassed: kpis?.quizzesPassed ?? 0,
      fastestTimeSeconds: kpis?.fastestTimeSeconds ?? null,
      totalCorrectAnswers: kpis?.totalCorrectAnswers ?? 0,
    };
  }

  public async getQuizHistory(
    studentId: string,
    query: QuizHistoryQuery,
  ): Promise<QuizHistoryPage> {
    const skip = (query.page - 1) * query.limit;
    const { items, total } = await this.repository.findHistoryPage(
      studentId,
      skip,
      query.limit,
    );
    const meta = buildPaginationMeta(query.page, query.limit, total);
    return { items, ...meta };
  }

  public async getQuizAnalytics(quizId: string): Promise<QuizAnalyticsResponse> {
    const quiz = await this.repository.findQuizSummary(quizId);
    if (!quiz) {
      throw new NotFoundError("Quiz not found", "QUIZ_NOT_FOUND");
    }

    const attempts = await this.repository.findSubmittedAttemptsForAnalytics(quizId);

    const result = await this.workers.run<QuizAnalyticsResult>("QUIZ_ANALYTICS", {
      attempts,
    });

    return { quizId: quiz.id, quizTitle: quiz.title, ...result };
  }
}