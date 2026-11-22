import { afterEach, describe, expect, it, jest } from "@jest/globals";
import { Types } from "mongoose";
import type {
  AttemptAnswerSubdocument,
  AttemptQuestionSnapshot,
  QuizAttemptDocument,
} from "./attempt.model";
import { submitAttemptBodySchema } from "./attempt.dto";
import { attemptRepository } from "./attempt.repository";
import { AttemptService } from "./attempt.service";
import type { QuestionDocument } from "../question/question.model";
import type { QuizDocument } from "../quiz/quiz.model";

const STUDENT_ID = "64b000000000000000000001";

function makeQuiz(): QuizDocument & { _id: Types.ObjectId } {
  return {
    _id: new Types.ObjectId(),
    diplomaId: new Types.ObjectId(),
    title: "Test quiz",
    description: "Test description",
    imageUrl: "https://example.com/quiz.png",
    durationMinutes: 15,
    passingScorePercentage: 50,
    instructions: [],
    isPublished: true,
    isArchived: false,
    questionsCount: 1,
    totalPoints: 2,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

function makeQuestion(
  quizId: Types.ObjectId,
): QuestionDocument & { _id: Types.ObjectId } {
  return {
    _id: new Types.ObjectId("64b000000000000000000010"),
    quizId,
    type: "single",
    text: "Question",
    options: [
      { optionId: "option-a", text: "A" },
      { optionId: "option-b", text: "B" },
    ],
    correctOptionIds: ["option-a"],
    points: 2,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}

function makeAttempt(
  status: QuizAttemptDocument["status"] = "IN_PROGRESS",
  startedAt = new Date(Date.now() - 60_000),
  answers: AttemptAnswerSubdocument[] = [],
  questionsSnapshot?: AttemptQuestionSnapshot[],
): QuizAttemptDocument & { _id: Types.ObjectId } {
  return {
    _id: new Types.ObjectId("64b000000000000000000020"),
    studentId: new Types.ObjectId(STUDENT_ID),
    quizId: new Types.ObjectId("64b000000000000000000030"),
    quizTitle: "Test quiz",
    quizImageUrl: "https://example.com/quiz.png",
    durationMinutes: 15,
    questionsCount: 1,
    passingScorePercentage: 50,
    status,
    startedAt,
    expiresAt: new Date(startedAt.getTime() + 15 * 60_000),
    submittedAt: null,
    questionsSnapshot:
      questionsSnapshot ??
      [
        {
          questionId: "64b000000000000000000010",
          text: "Question",
          type: "single",
          options: [
            { optionId: "option-a", text: "A" },
            { optionId: "option-b", text: "B" },
          ],
          correctOptionIds: ["option-a"],
          points: 2,
        },
      ],
    answers,
    scorePercentage: 0,
    correctCount: 0,
    incorrectCount: 0,
    earnedPoints: 0,
    totalPoints: 2,
    passed: false,
    timeSpentSeconds: 0,
    createdAt: startedAt,
    updatedAt: startedAt,
  };
}

describe("AttemptService", () => {
  afterEach(() => {
    jest.useRealTimers();
    jest.restoreAllMocks();
  });

  describe("startAttempt", () => {
    it("stores the answer key in the snapshot but does not return it", async () => {
      const quiz = makeQuiz();
      const question = makeQuestion(quiz._id);
      const createdAttempt = makeAttempt();

      jest
        .spyOn(attemptRepository, "findPublishedQuizById")
        .mockResolvedValue(quiz);
      jest
        .spyOn(attemptRepository, "findQuestionsByQuizId")
        .mockResolvedValue([question]);
      const createSpy = jest
        .spyOn(attemptRepository, "createAttempt")
        .mockResolvedValue(createdAttempt);
      const service = new AttemptService();

      const result = await service.startAttempt(
        STUDENT_ID,
        quiz._id.toString(),
      );
      const savedSnapshot = createSpy.mock.calls[0]?.[0].questionsSnapshot[0];
      const returnedQuestion = result.questions[0];

      expect(savedSnapshot?.correctOptionIds).toEqual(["option-a"]);
      expect(returnedQuestion).not.toHaveProperty("correctOptionIds");
    });
  });

  describe("submitAttempt", () => {
    it("accepts an empty answer list", () => {
      expect(submitAttemptBodySchema.safeParse({ answers: [] }).success).toBe(
        true,
      );
    });

    it("returns not found when the attempt is not owned by the student", async () => {
      jest
        .spyOn(attemptRepository, "findOwnedAttempt")
        .mockResolvedValue(null);
      const service = new AttemptService();

      await expect(
        service.submitAttempt(STUDENT_ID, new Types.ObjectId().toString(), []),
      ).rejects.toMatchObject({ code: "ATTEMPT_NOT_FOUND" });
    });

    it("rejects a repeated submission", async () => {
      const attempt = makeAttempt("SUBMITTED");
      jest
        .spyOn(attemptRepository, "findOwnedAttempt")
        .mockResolvedValue(attempt);
      const saveSpy = jest.spyOn(attemptRepository, "saveSubmittedAttempt");
      const service = new AttemptService();

      await expect(
        service.submitAttempt(STUDENT_ID, attempt._id.toString(), []),
      ).rejects.toMatchObject({ code: "ATTEMPT_ALREADY_SUBMITTED" });

      expect(saveSpy).not.toHaveBeenCalled();
    });

    it("allows submission at the exact end of the grace period and clamps time", async () => {
      const startedAt = new Date("2025-01-01T00:00:00.000Z");
      const attempt = makeAttempt("IN_PROGRESS", startedAt);
      const submittedAt = new Date(attempt.expiresAt.getTime() + 10_000);
      const answer: AttemptAnswerSubdocument = {
        questionId: attempt.questionsSnapshot[0]!.questionId,
        selectedOptionIds: ["option-a"],
      };

      jest.useFakeTimers().setSystemTime(submittedAt);
      jest
        .spyOn(attemptRepository, "findOwnedAttempt")
        .mockResolvedValue(attempt);
      const saveSpy = jest
        .spyOn(attemptRepository, "saveSubmittedAttempt")
        .mockImplementation(async (_attemptId, _studentId, data) => ({
          ...attempt,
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
        }));
      const service = new AttemptService();

      const result = await service.submitAttempt(
        STUDENT_ID,
        attempt._id.toString(),
        [answer],
      );

      expect(result.timeSpentSeconds).toBe(900);
      expect(saveSpy.mock.calls[0]?.[2].timeSpentSeconds).toBe(900);
    });

    it("marks the attempt expired after the grace period", async () => {
      const startedAt = new Date("2025-01-01T00:00:00.000Z");
      const attempt = makeAttempt("IN_PROGRESS", startedAt);
      const expiredAttempt = makeAttempt("EXPIRED", startedAt);
      const submittedAt = new Date(attempt.expiresAt.getTime() + 10_001);

      jest.useFakeTimers().setSystemTime(submittedAt);
      jest
        .spyOn(attemptRepository, "findOwnedAttempt")
        .mockResolvedValue(attempt);
      const expireSpy = jest
        .spyOn(attemptRepository, "expireAttempt")
        .mockResolvedValue(expiredAttempt);
      const saveSpy = jest.spyOn(attemptRepository, "saveSubmittedAttempt");
      const service = new AttemptService();

      await expect(
        service.submitAttempt(STUDENT_ID, attempt._id.toString(), []),
      ).rejects.toMatchObject({ code: "ATTEMPT_EXPIRED" });

      expect(expireSpy).toHaveBeenCalled();
      expect(saveSpy).not.toHaveBeenCalled();
    });

    it("allows only one of two concurrent submissions to be saved", async () => {
      const attempt = makeAttempt();
      const answer: AttemptAnswerSubdocument = {
        questionId: attempt.questionsSnapshot[0]!.questionId,
        selectedOptionIds: ["option-a"],
      };
      let hasBeenSaved = false;

      jest
        .spyOn(attemptRepository, "findOwnedAttempt")
        .mockResolvedValue(attempt);
      jest
        .spyOn(attemptRepository, "saveSubmittedAttempt")
        .mockImplementation(async (_attemptId, _studentId, data) => {
          if (hasBeenSaved) {
            return null;
          }

          hasBeenSaved = true;
          return {
            ...attempt,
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
          };
        });
      const service = new AttemptService();

      const results = await Promise.allSettled([
        service.submitAttempt(STUDENT_ID, attempt._id.toString(), [answer]),
        service.submitAttempt(STUDENT_ID, attempt._id.toString(), [answer]),
      ]);
      const fulfilledResults = results.filter(
        (result) => result.status === "fulfilled",
      );
      const rejectedResults = results.filter(
        (result) => result.status === "rejected",
      );

      expect(fulfilledResults).toHaveLength(1);
      expect(rejectedResults).toHaveLength(1);
      expect(rejectedResults[0]).toMatchObject({
        status: "rejected",
        reason: { code: "ATTEMPT_ALREADY_SUBMITTED" },
      });
    });
  });

  describe("getAttemptReview", () => {
    it("rejects review while the attempt is in progress", async () => {
      const attempt = makeAttempt("IN_PROGRESS");
      jest
        .spyOn(attemptRepository, "findOwnedAttempt")
        .mockResolvedValue(attempt);
      const service = new AttemptService();

      await expect(
        service.getAttemptReview(STUDENT_ID, attempt._id.toString()),
      ).rejects.toMatchObject({ code: "ATTEMPT_NOT_SUBMITTED" });
    });

    it("returns the review to the owner after submission", async () => {
      const questionId = "64b000000000000000000010";
      const attempt = makeAttempt("SUBMITTED", new Date(), [
        { questionId, selectedOptionIds: ["option-a"] },
      ]);
      const findOwnedSpy = jest
        .spyOn(attemptRepository, "findOwnedAttempt")
        .mockResolvedValue(attempt);
      const service = new AttemptService();

      const result = await service.getAttemptReview(
        STUDENT_ID,
        attempt._id.toString(),
      );

      expect(findOwnedSpy).toHaveBeenCalledWith(
        attempt._id.toString(),
        STUDENT_ID,
      );
      expect(result.questions[0]).toMatchObject({
        selectedOptionIds: ["option-a"],
        correctOptionIds: ["option-a"],
        isCorrect: true,
        pointsEarned: 2,
        maxPoints: 2,
      });
    });

    it("does not return another student's attempt", async () => {
      jest
        .spyOn(attemptRepository, "findOwnedAttempt")
        .mockResolvedValue(null);
      const service = new AttemptService();

      await expect(
        service.getAttemptReview(STUDENT_ID, new Types.ObjectId().toString()),
      ).rejects.toMatchObject({ code: "ATTEMPT_NOT_FOUND" });
    });
  });
});
