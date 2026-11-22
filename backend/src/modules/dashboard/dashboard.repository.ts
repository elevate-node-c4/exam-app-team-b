import { Types } from "mongoose";
import type { AnalyticsAttemptInput } from "../../common/workers/analytics.compute";
import { UserModel } from "../auth/auth.model";
import { QuizAttemptModel } from "../attempt/attempt.model";
import { QuizModel } from "../quiz/quiz.model";
import {
  buildHistoryFilter,
  buildStudentKpisPipeline,
  HISTORY_SORT,
} from "./dashboard.queries";
import type {
  DashboardKpisAggregateResult,
  DashboardProfile,
  QuizHistoryItem,
} from "./dashboard.model";

export const MAX_ANALYTICS_ATTEMPTS = 50_000;

export interface DashboardRepository {
  findProfile(userId: string): Promise<DashboardProfile | null>;
  aggregateStudentKpis(
    studentId: string,
  ): Promise<DashboardKpisAggregateResult | null>;
  findHistoryPage(
    studentId: string,
    skip: number,
    limit: number,
  ): Promise<{ items: QuizHistoryItem[]; total: number }>;
  findQuizSummary(quizId: string): Promise<{ id: string; title: string } | null>;
  findSubmittedAttemptsForAnalytics(
    quizId: string,
  ): Promise<AnalyticsAttemptInput[]>;
}

export class MongooseDashboardRepository implements DashboardRepository {
  public async findProfile(userId: string): Promise<DashboardProfile | null> {
    if (!Types.ObjectId.isValid(userId)) {
      return null;
    }
    const user = await UserModel.findById(userId)
      .select("firstName lastName avatarUrl")
      .lean()
      .exec();
    if (!user) {
      return null;
    }
    return {
      firstName: user.firstName,
      lastName: user.lastName,
      avatarUrl: user.avatarUrl ?? null,
    };
  }

  public async aggregateStudentKpis(
    studentId: string,
  ): Promise<DashboardKpisAggregateResult | null> {
    if (!Types.ObjectId.isValid(studentId)) {
      return null;
    }
    const rows = await QuizAttemptModel.aggregate<DashboardKpisAggregateResult>(
      buildStudentKpisPipeline(studentId),
    ).exec();
    return rows[0] ?? null;
  }

  public async findHistoryPage(
    studentId: string,
    skip: number,
    limit: number,
  ): Promise<{ items: QuizHistoryItem[]; total: number }> {
    if (!Types.ObjectId.isValid(studentId)) {
      return { items: [], total: 0 };
    }
    const filter = buildHistoryFilter(studentId);

    const [docs, total] = await Promise.all([
      QuizAttemptModel.find(filter)
        .select(
          "quizId quizTitle quizImageUrl questionsCount durationMinutes correctCount scorePercentage passed timeSpentSeconds submittedAt updatedAt",
        )
        .sort(HISTORY_SORT)
        .skip(skip)
        .limit(limit)
        .lean()
        .exec(),
      QuizAttemptModel.countDocuments(filter).exec(),
    ]);

    const items: QuizHistoryItem[] = docs.map((doc) => ({
      attemptId: doc._id.toString(),
      quizId: doc.quizId.toString(),
      quizTitle: doc.quizTitle,
      quizImageUrl: doc.quizImageUrl,
      questionsCount: doc.questionsCount,
      durationMinutes: doc.durationMinutes,
      correctCount: doc.correctCount,
      scorePercentage: doc.scorePercentage,
      passed: doc.passed,
      timeSpentSeconds: doc.timeSpentSeconds,
      submittedAt: doc.submittedAt ?? doc.updatedAt,
    }));

    return { items, total };
  }

  public async findQuizSummary(
    quizId: string,
  ): Promise<{ id: string; title: string } | null> {
    if (!Types.ObjectId.isValid(quizId)) {
      return null;
    }
    const quiz = await QuizModel.findById(quizId).select("title").lean().exec();
    return quiz ? { id: quiz._id.toString(), title: quiz.title } : null;
  }

  public async findSubmittedAttemptsForAnalytics(
    quizId: string,
  ): Promise<AnalyticsAttemptInput[]> {
    if (!Types.ObjectId.isValid(quizId)) {
      return [];
    }
    // Projection keeps only what the worker needs (no question text / options).
    const docs = await QuizAttemptModel.find({ quizId, status: "SUBMITTED" })
      .select(
        "scorePercentage passed timeSpentSeconds answers questionsSnapshot.questionId questionsSnapshot.correctOptionIds questionsSnapshot.points",
      )
      .limit(MAX_ANALYTICS_ATTEMPTS)
      .lean()
      .exec();

    // Plain objects only => cheap, safe structured-clone into the worker.
    return docs.map((doc) => ({
      scorePercentage: doc.scorePercentage,
      passed: doc.passed,
      timeSpentSeconds: doc.timeSpentSeconds,
      answers: doc.answers.map((a) => ({
        questionId: a.questionId,
        selectedOptionIds: [...a.selectedOptionIds],
      })),
      questions: doc.questionsSnapshot.map((q) => ({
        questionId: q.questionId,
        correctOptionIds: [...q.correctOptionIds],
        points: q.points,
      })),
    }));
  }
}

export const dashboardRepository = new MongooseDashboardRepository();