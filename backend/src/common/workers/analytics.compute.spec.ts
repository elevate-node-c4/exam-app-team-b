import {
  computeQuizAnalytics,
  percentile,
  type AnalyticsAttemptInput,
} from "./analytics.compute";

const QUESTIONS = [
  { questionId: "q1", correctOptionIds: ["a"], points: 1 },
  { questionId: "q2", correctOptionIds: ["a", "c"], points: 1 },
];

function makeAttempt(
  score: number,
  passed: boolean,
  time: number,
  answers: AnalyticsAttemptInput["answers"],
): AnalyticsAttemptInput {
  return {
    scorePercentage: score,
    passed,
    timeSpentSeconds: time,
    answers,
    questions: QUESTIONS,
  };
}

describe("percentile", () => {
  it("returns 0 for an empty list", () => {
    expect(percentile([], 50)).toBe(0);
  });

  it("uses nearest-rank", () => {
    const sorted = [10, 20, 30, 40, 50, 60, 70, 80, 90, 100];
    expect(percentile(sorted, 50)).toBe(50);
    expect(percentile(sorted, 90)).toBe(90);
    expect(percentile(sorted, 100)).toBe(100);
  });
});

describe("computeQuizAnalytics", () => {
  it("returns zeros and 10 empty buckets when there are no attempts", () => {
    const result = computeQuizAnalytics([]);

    expect(result.attemptsCount).toBe(0);
    expect(result.passRate).toBe(0);
    expect(result.averageScore).toBe(0);
    expect(result.scoreDistribution).toHaveLength(10);
    expect(result.scoreDistribution.every((b) => b.count === 0)).toBe(true);
    expect(result.questions).toEqual([]);
  });

  it("builds the histogram (100 goes in the last bucket)", () => {
    const attempts = [
      makeAttempt(0, false, 10, []),
      makeAttempt(9, false, 10, []),
      makeAttempt(50, true, 10, []),
      makeAttempt(99, true, 10, []),
      makeAttempt(100, true, 10, []),
    ];
    const { scoreDistribution } = computeQuizAnalytics(attempts);

    expect(scoreDistribution[0]?.count).toBe(2); // 0-9
    expect(scoreDistribution[5]?.count).toBe(1); // 50-59
    expect(scoreDistribution[9]?.range).toBe("90-100");
    expect(scoreDistribution[9]?.count).toBe(2); // 99 and 100
  });

  it("computes pass rate, average and percentiles", () => {
    const attempts = [
      makeAttempt(40, false, 100, []),
      makeAttempt(60, true, 200, []),
      makeAttempt(80, true, 300, []),
      makeAttempt(100, true, 400, []),
    ];
    const result = computeQuizAnalytics(attempts);

    expect(result.passedCount).toBe(3);
    expect(result.passRate).toBe(0.75);
    expect(result.averageScore).toBe(70);
    expect(result.scorePercentiles.p50).toBe(60);
    expect(result.timeSpentSeconds.p90).toBe(400);
    expect(result.timeSpentSeconds.average).toBe(250);
  });

  it("grades per-question with exact-set matching (dedupe, no partial credit)", () => {
    const attempts = [
      // q1 right, q2 right (out of order + duplicate)
      makeAttempt(100, true, 10, [
        { questionId: "q1", selectedOptionIds: ["a"] },
        { questionId: "q2", selectedOptionIds: ["c", "a", "a"] },
      ]),
      // q1 wrong, q2 partial => wrong
      makeAttempt(0, false, 10, [
        { questionId: "q1", selectedOptionIds: ["b"] },
        { questionId: "q2", selectedOptionIds: ["a"] },
      ]),
    ];
    const { questions } = computeQuizAnalytics(attempts);
    const q1 = questions.find((q) => q.questionId === "q1");
    const q2 = questions.find((q) => q.questionId === "q2");

    expect(q1).toMatchObject({ attemptsCount: 2, correctCount: 1, failureRate: 0.5 });
    expect(q2).toMatchObject({ attemptsCount: 2, correctCount: 1, difficultyIndex: 0.5 });
  });

  it("treats an unanswered question as wrong", () => {
    const { questions } = computeQuizAnalytics([makeAttempt(0, false, 10, [])]);

    expect(questions.every((q) => q.correctCount === 0 && q.failureRate === 1)).toBe(true);
  });

  it("gives a positive discrimination when strong students get it right and weak ones don't", () => {
    const strong = makeAttempt(90, true, 10, [
      { questionId: "q1", selectedOptionIds: ["a"] },
    ]);
    const weak = makeAttempt(10, false, 10, [
      { questionId: "q1", selectedOptionIds: ["b"] },
    ]);
    const middle = makeAttempt(50, true, 10, [
      { questionId: "q1", selectedOptionIds: ["a"] },
    ]);
    const { questions } = computeQuizAnalytics([weak, middle, strong]);
    const q1 = questions.find((q) => q.questionId === "q1");

    expect(q1?.discriminationIndex).toBe(1);
  });
});