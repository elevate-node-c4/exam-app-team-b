import { Types } from "mongoose";
import { QuestionModel, type QuestionDocument } from "../question/question.model";
import { QuizModel, type QuizDocument } from "../quiz/quiz.model";
import {
  QuizAttemptModel,
  type AttemptAnswerSubdocument,
  type AttemptQuestionSnapshot,
  type QuizAttemptDocument,
} from "./attempt.model";

export interface CreateAttemptData {
  studentId: string;
  quiz: QuizDocument & { _id: Types.ObjectId };
  questionsSnapshot: AttemptQuestionSnapshot[];
  startedAt: Date;
  expiresAt: Date;
  totalPoints: number;
}

export interface SubmittedAttemptData {
  answers: AttemptAnswerSubdocument[];
  submittedAt: Date;
  scorePercentage: number;
  correctCount: number;
  incorrectCount: number;
  earnedPoints: number;
  totalPoints: number;
  passed: boolean;
  timeSpentSeconds: number;
}

export interface AttemptRepository {
  findPublishedQuizById(
    quizId: string,
  ): Promise<(QuizDocument & { _id: Types.ObjectId }) | null>;
  findQuestionsByQuizId(
    quizId: string,
  ): Promise<Array<QuestionDocument & { _id: Types.ObjectId }>>;
  createAttempt(
    data: CreateAttemptData,
  ): Promise<QuizAttemptDocument & { _id: Types.ObjectId }>;
  findOwnedAttempt(
    attemptId: string,
    studentId: string,
  ): Promise<(QuizAttemptDocument & { _id: Types.ObjectId }) | null>;
  claimAttemptForSubmission(
    attemptId: string,
    studentId: string,
  ): Promise<(QuizAttemptDocument & { _id: Types.ObjectId }) | null>;
  saveSubmittedAttempt(
    attemptId: string,
    studentId: string,
    data: SubmittedAttemptData,
  ): Promise<(QuizAttemptDocument & { _id: Types.ObjectId }) | null>;
  expireAttempt(
    attemptId: string,
    studentId: string,
    submittedAt: Date,
  ): Promise<(QuizAttemptDocument & { _id: Types.ObjectId }) | null>;
}

export class MongooseAttemptRepository implements AttemptRepository {
  public async findPublishedQuizById(
    quizId: string,
  ): Promise<(QuizDocument & { _id: Types.ObjectId }) | null> {
    if (!Types.ObjectId.isValid(quizId)) {
      return null;
    }

    return QuizModel.findOne({
      _id: quizId,
      isPublished: true,
    }).exec();
  }

  public async findQuestionsByQuizId(
    quizId: string,
  ): Promise<Array<QuestionDocument & { _id: Types.ObjectId }>> {
    if (!Types.ObjectId.isValid(quizId)) {
      return [];
    }

    return QuestionModel.find({ quizId }).sort({ _id: 1 }).exec();
  }

  public async createAttempt(
    data: CreateAttemptData,
  ): Promise<QuizAttemptDocument & { _id: Types.ObjectId }> {
    const attempt = await QuizAttemptModel.create({
      studentId: new Types.ObjectId(data.studentId),
      quizId: data.quiz._id,
      quizTitle: data.quiz.title,
      quizImageUrl: data.quiz.imageUrl,
      durationMinutes: data.quiz.durationMinutes,
      questionsCount: data.questionsSnapshot.length,
      passingScorePercentage: data.quiz.passingScorePercentage,
      status: "IN_PROGRESS",
      startedAt: data.startedAt,
      expiresAt: data.expiresAt,
      questionsSnapshot: data.questionsSnapshot,
      answers: [],
      scorePercentage: 0,
      correctCount: 0,
      incorrectCount: 0,
      earnedPoints: 0,
      totalPoints: data.totalPoints,
      passed: false,
      timeSpentSeconds: 0,
    });

    return attempt;
  }

  public async findOwnedAttempt(
    attemptId: string,
    studentId: string,
  ): Promise<(QuizAttemptDocument & { _id: Types.ObjectId }) | null> {
    if (
      !Types.ObjectId.isValid(attemptId) ||
      !Types.ObjectId.isValid(studentId)
    ) {
      return null;
    }

    return QuizAttemptModel.findOne({
      _id: attemptId,
      studentId,
    }).exec();
  }

  public async claimAttemptForSubmission(
    attemptId: string,
    studentId: string,
  ): Promise<(QuizAttemptDocument & { _id: Types.ObjectId }) | null> {
    if (
      !Types.ObjectId.isValid(attemptId) ||
      !Types.ObjectId.isValid(studentId)
    ) {
      return null;
    }

    return QuizAttemptModel.findOneAndUpdate(
      {
        _id: attemptId,
        studentId,
        status: "IN_PROGRESS",
      },
      {
        $set: { status: "SUBMITTING" },
      },
      { new: true },
    ).exec();
  }

  public async saveSubmittedAttempt(
    attemptId: string,
    studentId: string,
    data: SubmittedAttemptData,
  ): Promise<(QuizAttemptDocument & { _id: Types.ObjectId }) | null> {
    return QuizAttemptModel.findOneAndUpdate(
      {
        _id: attemptId,
        studentId,
        status: "SUBMITTING",
      },
      {
        $set: {
          status: "SUBMITTED",
          submittedAt: data.submittedAt,
          answers: data.answers,
          scorePercentage: data.scorePercentage,
          correctCount: data.correctCount,
          incorrectCount: data.incorrectCount,
          earnedPoints: data.earnedPoints,
          totalPoints: data.totalPoints,
          passed: data.passed,
          timeSpentSeconds: data.timeSpentSeconds,
        },
      },
      { new: true },
    ).exec();
  }

  public async expireAttempt(
    attemptId: string,
    studentId: string,
    submittedAt: Date,
  ): Promise<(QuizAttemptDocument & { _id: Types.ObjectId }) | null> {
    return QuizAttemptModel.findOneAndUpdate(
      {
        _id: attemptId,
        studentId,
        status: "SUBMITTING",
      },
      {
        $set: {
          status: "EXPIRED",
          submittedAt,
          answers: [],
          scorePercentage: 0,
          correctCount: 0,
          incorrectCount: 0,
          earnedPoints: 0,
          passed: false,
          timeSpentSeconds: 0,
        },
      },
      { new: true },
    ).exec();
  }
}

export const attemptRepository = new MongooseAttemptRepository();