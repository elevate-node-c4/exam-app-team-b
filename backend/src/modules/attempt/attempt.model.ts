import { Schema, Types, model } from "mongoose";
import {
  QUESTION_TYPES,
  type QuestionOptionSubdocument,
  type QuestionType,
} from "../question/question.model";

export const ATTEMPT_STATUSES = [
  "IN_PROGRESS",
  "SUBMITTING",
  "SUBMITTED",
  "EXPIRED",
] as const;
export type AttemptStatus = (typeof ATTEMPT_STATUSES)[number];

export interface AttemptQuestionSnapshot {
  questionId: string;
  text: string;
  type: QuestionType;
  options: QuestionOptionSubdocument[];
  correctOptionIds: string[];
  points: number;
}

export interface AttemptAnswerSubdocument {
  questionId: string;
  selectedOptionIds: string[];
}

export interface QuizAttemptDocument {
  studentId: Types.ObjectId;
  quizId: Types.ObjectId;
  quizTitle: string;
  quizImageUrl: string;
  durationMinutes: number;
  questionsCount: number;
  passingScorePercentage: number;
  status: AttemptStatus;
  startedAt: Date;
  expiresAt: Date;
  submittedAt?: Date | null | undefined;
  questionsSnapshot: AttemptQuestionSnapshot[];
  answers: AttemptAnswerSubdocument[];
  scorePercentage: number;
  correctCount: number;
  incorrectCount: number;
  earnedPoints: number;
  totalPoints: number;
  passed: boolean;
  timeSpentSeconds: number;
  createdAt: Date;
  updatedAt: Date;
}

const attemptOptionSchema = new Schema<QuestionOptionSubdocument>(
  {
    optionId: { type: String, required: true, trim: true },
    text: { type: String, required: true, trim: true },
  },
  { _id: false },
);

const attemptQuestionSnapshotSchema = new Schema<AttemptQuestionSnapshot>(
  {
    questionId: { type: String, required: true },
    text: { type: String, required: true },
    type: { type: String, enum: QUESTION_TYPES, required: true },
    options: { type: [attemptOptionSchema], required: true },
    correctOptionIds: { type: [String], required: true },
    points: { type: Number, required: true, min: 1 },
  },
  { _id: false },
);

const attemptAnswerSchema = new Schema<AttemptAnswerSubdocument>(
  {
    questionId: { type: String, required: true },
    selectedOptionIds: { type: [String], default: [], required: true },
  },
  { _id: false },
);

const quizAttemptSchema = new Schema<QuizAttemptDocument>(
  {
    studentId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    quizId: {
      type: Schema.Types.ObjectId,
      ref: "Quiz",
      required: true,
    },
    quizTitle: { type: String, required: true, trim: true },
    quizImageUrl: { type: String, required: true, trim: true },
    durationMinutes: { type: Number, required: true, min: 1 },
    questionsCount: { type: Number, required: true, min: 1 },
    passingScorePercentage: { type: Number, required: true, min: 0, max: 100 },
    status: {
      type: String,
      enum: ATTEMPT_STATUSES,
      default: "IN_PROGRESS",
      required: true,
    },
    startedAt: { type: Date, required: true },
    expiresAt: { type: Date, required: true },
    submittedAt: { type: Date, default: null },
    questionsSnapshot: { type: [attemptQuestionSnapshotSchema], required: true },
    answers: { type: [attemptAnswerSchema], default: [], required: true },
    scorePercentage: { type: Number, default: 0, min: 0, max: 100, required: true },
    correctCount: { type: Number, default: 0, min: 0, required: true },
    incorrectCount: { type: Number, default: 0, min: 0, required: true },
    earnedPoints: { type: Number, default: 0, min: 0, required: true },
    totalPoints: { type: Number, required: true, min: 0 },
    passed: { type: Boolean, default: false, required: true },
    timeSpentSeconds: { type: Number, default: 0, min: 0, required: true },
  },
  {
    timestamps: true,
  },
);

quizAttemptSchema.index({ studentId: 1, submittedAt: -1, status: 1 });
quizAttemptSchema.index({ studentId: 1, status: 1, passed: 1 });
quizAttemptSchema.index({ studentId: 1, quizId: 1, status: 1 });
quizAttemptSchema.index({ quizId: 1, status: 1 });

export const QuizAttemptModel = model<QuizAttemptDocument>(
  "QuizAttempt",
  quizAttemptSchema,
);

// abdo