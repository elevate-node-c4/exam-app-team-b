import { describe, expect, it } from "@jest/globals";
import type {
  AttemptAnswerSubdocument,
  AttemptQuestionSnapshot,
} from "../attempt.model";
import { calculateScore } from "./score-calculator";

const questions: AttemptQuestionSnapshot[] = [
  {
    questionId: "question-1",
    text: "Multi-choice question",
    type: "multi",
    options: [
      { optionId: "option-a", text: "A" },
      { optionId: "option-b", text: "B" },
      { optionId: "option-c", text: "C" },
    ],
    correctOptionIds: ["option-a", "option-c"],
    points: 2,
  },
  {
    questionId: "question-2",
    text: "Single-choice question",
    type: "single",
    options: [
      { optionId: "option-x", text: "X" },
      { optionId: "option-y", text: "Y" },
    ],
    correctOptionIds: ["option-x"],
    points: 1,
  },
];

describe("calculateScore", () => {
  it("accepts an exact multi-choice match regardless of order or duplicates", () => {
    const answers: AttemptAnswerSubdocument[] = [
      {
        questionId: "question-1",
        selectedOptionIds: ["option-c", "option-a", "option-a"],
      },
      {
        questionId: "question-2",
        selectedOptionIds: ["option-x"],
      },
    ];

    expect(calculateScore(questions, answers, 100)).toEqual({
      totalPoints: 3,
      earnedPoints: 3,
      correctCount: 2,
      incorrectCount: 0,
      scorePercentage: 100,
      passed: true,
    });
  });

  it.each([
    ["missing a correct option", ["option-a"]],
    ["including an incorrect option", ["option-a", "option-b", "option-c"]],
  ])("awards no partial credit when the answer is %s", (_description, selectedOptionIds) => {
    const answers: AttemptAnswerSubdocument[] = [
      {
        questionId: "question-1",
        selectedOptionIds,
      },
    ];

    const result = calculateScore(questions, answers, 50);

    expect(result.earnedPoints).toBe(0);
    expect(result.correctCount).toBe(0);
    expect(result.incorrectCount).toBe(2);
  });

  it("counts unanswered questions in the denominator", () => {
    const answers: AttemptAnswerSubdocument[] = [
      {
        questionId: "question-1",
        selectedOptionIds: ["option-a", "option-c"],
      },
    ];

    expect(calculateScore(questions, answers, 67)).toEqual({
      totalPoints: 3,
      earnedPoints: 2,
      correctCount: 1,
      incorrectCount: 1,
      scorePercentage: 67,
      passed: true,
    });
  });

  it("fails when the score is below the passing threshold", () => {
    const answers: AttemptAnswerSubdocument[] = [
      {
        questionId: "question-1",
        selectedOptionIds: ["option-a", "option-c"],
      },
    ];

    expect(calculateScore(questions, answers, 68).passed).toBe(false);
  });

  it("scores a completely unanswered attempt as zero", () => {
    expect(calculateScore(questions, [], 50)).toEqual({
      totalPoints: 3,
      earnedPoints: 0,
      correctCount: 0,
      incorrectCount: 2,
      scorePercentage: 0,
      passed: false,
    });
  });
});
