import {
  BadRequestError,
  ConflictError,
  ForbiddenError,
  NotFoundError,
} from "../../common/errors/app-error";
import type { AttemptAnswerSubdocument } from "./attempt.model";
import { attemptRepository } from "./attempt.repository";
import { calculateScore } from "./utils/score-calculator";

export class AttemptService {
  // ================== startAttempt ==================
  public async startAttempt(studentId: string, quizId: string) {
    // step: find quiz
    const quiz = await attemptRepository.findPublishedQuizById(quizId);
    if (!quiz) {
      throw new NotFoundError("Quiz not found", "QUIZ_NOT_FOUND");
    }

    // step: check quiz duration
    if (quiz.durationMinutes < 1) {
      throw new BadRequestError(
        "Quiz duration must be at least one minute",
        "INVALID_QUIZ_DURATION",
      );
    }

    // step: find questions
    const questions = await attemptRepository.findQuestionsByQuizId(quizId);
    if (questions.length === 0) {
      throw new BadRequestError(
        "Quiz must contain at least one question",
        "QUIZ_HAS_NO_QUESTIONS",
      );
    }

    // step: create attempt
    const questionsSnapshot = questions.map((question) => ({
      questionId: question._id.toString(),
      text: question.text,
      type: question.type,
      options: question.options.map((option) => ({
        optionId: option.optionId,
        text: option.text,
      })),
      correctOptionIds: question.correctOptionIds,
      points: question.points,
    }));

    const totalPoints = questionsSnapshot.reduce(
      (total, question) => total + question.points,
      0,
    );

    const startedAt = new Date();
    const expiresAt = new Date(
      startedAt.getTime() + quiz.durationMinutes * 60_000,
    );

    const attempt = await attemptRepository.createAttempt({
      studentId,
      quiz,
      questionsSnapshot,
      startedAt,
      expiresAt,
      totalPoints,
    });

    // step: return result
    return {
      attemptId: attempt._id.toString(),
      quizTitle: attempt.quizTitle,
      durationMinutes: attempt.durationMinutes,
      startedAt: attempt.startedAt,
      expiresAt: attempt.expiresAt,
      questions: questionsSnapshot.map(
        ({ correctOptionIds: _correctOptionIds, ...question }) => question,
      ),
    };
  }

  // ================== submitAttempt ==================
  public async submitAttempt(
    studentId: string,
    attemptId: string,
    answers: AttemptAnswerSubdocument[],
  ) {
    const submittedAt = new Date();

    // step: find attempt owned by student
    const attempt = await attemptRepository.findOwnedAttempt(
      attemptId,
      studentId,
    );

    if (!attempt) {
      throw new NotFoundError("Attempt not found", "ATTEMPT_NOT_FOUND");
    }

    // step: check attempt status
    if (attempt.status !== "IN_PROGRESS") {
      throw new ConflictError(
        "Attempt has already been submitted",
        "ATTEMPT_ALREADY_SUBMITTED",
      );
    }

    // step: check submission deadline and grace period
    const gracePeriodMs = 10_000;

    if (submittedAt.getTime() > attempt.expiresAt.getTime() + gracePeriodMs) {
      const claimedAttempt =
        await attemptRepository.claimAttemptForSubmission(attemptId, studentId);

      if (!claimedAttempt) {
        throw new ConflictError(
          "Attempt has already been submitted",
          "ATTEMPT_ALREADY_SUBMITTED",
        );
      }

      const expiredAttempt = await attemptRepository.expireAttempt(
        attemptId,
        studentId,
        submittedAt,
      );

      if (!expiredAttempt) {
        throw new ConflictError(
          "Attempt could not be marked as expired",
          "ATTEMPT_STATE_CHANGED",
        );
      }

      throw new BadRequestError(
        "Quiz submission grace window has expired",
        "ATTEMPT_EXPIRED",
      );
    }

    // step: validate submitted answers against snapshot
    const normalizedAnswers = answers.map((answer) => {
      const question = attempt.questionsSnapshot.find(
        (item) => item.questionId === answer.questionId,
      );

      if (!question) {
        throw new BadRequestError(
          "Answer contains a question outside this attempt",
          "INVALID_QUESTION_ID",
        );
      }

      const validOptionIds = new Set(
        question.options.map((option) => option.optionId),
      );

      if (answer.selectedOptionIds.some((id) => !validOptionIds.has(id))) {
        throw new BadRequestError(
          "Answer contains an invalid option",
          "INVALID_OPTION_ID",
        );
      }

      return {
        questionId: answer.questionId,
        selectedOptionIds: [...new Set(answer.selectedOptionIds)],
      };
    });

    // step: claim attempt atomically
    const claimedAttempt = await attemptRepository.claimAttemptForSubmission(
      attemptId,
      studentId,
    );

    if (!claimedAttempt) {
      throw new ConflictError(
        "Attempt has already been submitted",
        "ATTEMPT_ALREADY_SUBMITTED",
      );
    }

    // step: calculate score
    const score = calculateScore(
      attempt.questionsSnapshot,
      normalizedAnswers,
      attempt.passingScorePercentage,
    );

    // step: calculate clamped time spent
    const durationSeconds = attempt.durationMinutes * 60;
    const timeSpentSeconds = Math.max(
      0,
      Math.min(
        Math.round(
          (submittedAt.getTime() - attempt.startedAt.getTime()) / 1000,
        ),
        durationSeconds,
      ),
    );

    // step: save submitted result
    const submittedAttempt = await attemptRepository.saveSubmittedAttempt(
      attemptId,
      studentId,
      {
        answers: normalizedAnswers,
        submittedAt,
        scorePercentage: score.scorePercentage,
        correctCount: score.correctCount,
        incorrectCount: score.incorrectCount,
        earnedPoints: score.earnedPoints,
        totalPoints: score.totalPoints,
        passed: score.passed,
        timeSpentSeconds,
      },
    );

    if (!submittedAttempt) {
      throw new ConflictError(
        "Attempt could not be submitted",
        "ATTEMPT_STATE_CHANGED",
      );
    }

    // step: return score summary
    return {
      attemptId: submittedAttempt._id.toString(),
      scorePercentage: submittedAttempt.scorePercentage,
      correctCount: submittedAttempt.correctCount,
      incorrectCount: submittedAttempt.incorrectCount,
      earnedPoints: submittedAttempt.earnedPoints,
      totalPoints: submittedAttempt.totalPoints,
      passed: submittedAttempt.passed,
      timeSpentSeconds: submittedAttempt.timeSpentSeconds,
    };
  }

  // ================== getAttemptReview ==================
  public async getAttemptReview(studentId: string, attemptId: string) {
    // step: find attempt owned by student
    const attempt = await attemptRepository.findOwnedAttempt(
      attemptId,
      studentId,
    );

    if (!attempt) {
      throw new NotFoundError("Attempt not found", "ATTEMPT_NOT_FOUND");
    }

    // step: check attempt is submitted or expired
    if (attempt.status !== "SUBMITTED" && attempt.status !== "EXPIRED") {
      throw new ForbiddenError(
        "Attempt review is not available before submission",
        "ATTEMPT_NOT_SUBMITTED",
      );
    }

    // step: map snapshot questions with selected and correct answers
    const answersByQuestionId = new Map(
      attempt.answers.map((answer) => [
        answer.questionId,
        answer.selectedOptionIds,
      ]),
    );

    const questions = attempt.questionsSnapshot.map((question) => {
      const selectedOptionIds =
        answersByQuestionId.get(question.questionId) ?? [];
      const correctOptionIds = question.correctOptionIds;
      const selectedSet = new Set(selectedOptionIds);
      const correctSet = new Set(correctOptionIds);

      const isCorrect =
        selectedSet.size === correctSet.size &&
        [...correctSet].every((id) => selectedSet.has(id));

      return {
        questionId: question.questionId,
        text: question.text,
        type: question.type,
        options: question.options,
        selectedOptionIds,
        correctOptionIds,
        isCorrect,
        pointsEarned: isCorrect ? question.points : 0,
        maxPoints: question.points,
      };
    });

    // step: return review
    return {
      attemptId: attempt._id.toString(),
      quizTitle: attempt.quizTitle,
      submittedAt: attempt.submittedAt,
      questions,
    };
  }
}
