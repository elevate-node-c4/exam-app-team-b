import {
  AttemptAnswerSubdocument,
  AttemptQuestionSnapshot,
} from "../attempt.model";

export interface CalculateScoreResponse {
  totalPoints: number;
  earnedPoints: number;
  correctCount: number;
  incorrectCount: number;
  scorePercentage: number;
  passed: boolean;
}

export function calculateScore(
  questionsSnapshot: AttemptQuestionSnapshot[],
  answers: AttemptAnswerSubdocument[],
  passingScorePercentage: number,
): CalculateScoreResponse {
  let result = {
    totalPoints: 0,
    earnedPoints: 0,
    correctCount: 0,
    incorrectCount: 0,
    scorePercentage: 0,
    passed: false,
  };

  const answersMap = new Map(
    answers.map((a) => [a.questionId, a.selectedOptionIds]),
  );

  for (const question of questionsSnapshot) {
    result.totalPoints += question.points;

    const selectedOptionIds = answersMap.get(question.questionId);
    if (!selectedOptionIds) {
      result.incorrectCount++;
      continue;
    }
    const correctSet = new Set(question.correctOptionIds);
    const selectedSet = new Set(selectedOptionIds);

    const isCorrect =
      correctSet.size === selectedSet.size &&
      [...correctSet].every((optionId) => selectedSet.has(optionId));

    if (isCorrect) {
      result.earnedPoints += question.points;
      result.correctCount++;
    } else {
      result.incorrectCount++;
    }
  }

  result.scorePercentage =
    result.totalPoints > 0
      ? Math.round((result.earnedPoints / result.totalPoints) * 100)
      : 0;

  if (result.scorePercentage >= passingScorePercentage) {
    result.passed = true;
  }
  return result;
}

// export interface AttemptQuestionSnapshot {
//   questionId: string;
//   text: string;
//   type: QuestionType;
//   options: QuestionOptionSubdocument[];
//   correctOptionIds: string[];
//   points: number;
// }

// export interface QuestionDocument {
//   quizId: Types.ObjectId;
//   type: QuestionType;
//   text: string;
//   options: QuestionOptionSubdocument[];
//   correctOptionIds: string[];
//   points: number;
//   createdAt: Date;
//   updatedAt: Date;
// }

// export const QUESTION_TYPES = ["single", "multi"] as const;
// export type QuestionType = (typeof QUESTION_TYPES)[number];

// export interface QuestionOptionSubdocument {
//   optionId: string;
//   text: string;
// }

// =====================================================

// export interface AttemptAnswerSubdocument {
//   questionId: string;
//   selectedOptionIds: string[];
// }
