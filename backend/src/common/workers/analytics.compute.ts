export interface AnalyticsAttemptInput {
  scorePercentage: number;
  passed: boolean;
  timeSpentSeconds: number;
  answers: Array<{ questionId: string; selectedOptionIds: string[] }>;
  questions: Array<{
    questionId: string;
    correctOptionIds: string[];
    points: number;
  }>;
}

export interface ScoreBucket {
  range: string;
  from: number;
  to: number;
  count: number;
}

export interface QuestionStat {
  questionId: string;
  attemptsCount: number;
  correctCount: number;
  /** correctCount / attemptsCount  (1 = very easy, 0 = nobody got it) */
  difficultyIndex: number;
  /** 1 - difficultyIndex */
  failureRate: number;
  /** pUpper27% - pLower27%  (> 0.3 is a good question, < 0 is a suspicious key) */
  discriminationIndex: number;
}

export interface QuizAnalyticsResult {
  attemptsCount: number;
  passedCount: number;
  passRate: number;
  averageScore: number;
  scoreDistribution: ScoreBucket[];
  scorePercentiles: { p50: number; p75: number; p90: number };
  timeSpentSeconds: { average: number; p50: number; p90: number };
  questions: QuestionStat[];
}

const BUCKET_SIZE = 10;
const BUCKETS_COUNT = 10;
const DISCRIMINATION_GROUP_RATIO = 0.27;

function round3(value: number): number {
  return Math.round(value * 1000) / 1000;
}

/** Nearest-rank percentile over an ASCENDING sorted array. */
export function percentile(sortedAscending: readonly number[], p: number): number {
  if (sortedAscending.length === 0) {
    return 0;
  }
  const rank = Math.ceil((p / 100) * sortedAscending.length);
  const index = Math.min(sortedAscending.length - 1, Math.max(0, rank - 1));
  return sortedAscending[index] ?? 0;
}

function average(values: readonly number[]): number {
  if (values.length === 0) {
    return 0;
  }
  const sum = values.reduce((total, value) => total + value, 0);
  return round3(sum / values.length);
}

function buildDistribution(scores: readonly number[]): ScoreBucket[] {
  const buckets: ScoreBucket[] = Array.from({ length: BUCKETS_COUNT }, (_, i) => {
    const from = i * BUCKET_SIZE;
    const to = i === BUCKETS_COUNT - 1 ? 100 : from + BUCKET_SIZE - 1;
    return { range: `${from}-${to}`, from, to, count: 0 };
  });

  for (const score of scores) {
    const clamped = Math.min(100, Math.max(0, score));
    const index = Math.min(BUCKETS_COUNT - 1, Math.floor(clamped / BUCKET_SIZE));
    const bucket = buckets[index];
    if (bucket) {
      bucket.count += 1;
    }
  }
  return buckets;
}

/** Exact-set comparison (same rule as BR-13): dedupe, then compare sets. */
function isExactMatch(selected: readonly string[], correct: readonly string[]): boolean {
  const selectedSet = new Set(selected);
  const correctSet = new Set(correct);
  if (selectedSet.size !== correctSet.size) {
    return false;
  }
  for (const id of correctSet) {
    if (!selectedSet.has(id)) {
      return false;
    }
  }
  return true;
}

interface GradedAttempt {
  score: number;
  questionIds: string[];
  correctQuestionIds: Set<string>;
}

function gradeAttempt(attempt: AnalyticsAttemptInput): GradedAttempt {
  const selectedByQuestion = new Map<string, string[]>();
  for (const answer of attempt.answers) {
    selectedByQuestion.set(answer.questionId, answer.selectedOptionIds);
  }

  const correctQuestionIds = new Set<string>();
  const questionIds: string[] = [];
  for (const question of attempt.questions) {
    questionIds.push(question.questionId);
    const selected = selectedByQuestion.get(question.questionId) ?? [];
    if (isExactMatch(selected, question.correctOptionIds)) {
      correctQuestionIds.add(question.questionId);
    }
  }

  return { score: attempt.scorePercentage, questionIds, correctQuestionIds };
}

function buildQuestionStats(attempts: readonly AnalyticsAttemptInput[]): QuestionStat[] {
  const graded = attempts.map(gradeAttempt);

  const totals = new Map<string, { attempts: number; correct: number }>();
  for (const item of graded) {
    for (const questionId of item.questionIds) {
      const entry = totals.get(questionId) ?? { attempts: 0, correct: 0 };
      entry.attempts += 1;
      if (item.correctQuestionIds.has(questionId)) {
        entry.correct += 1;
      }
      totals.set(questionId, entry);
    }
  }

  // Upper / lower 27% groups by total score (classic item-discrimination method)
  const byScoreDesc = [...graded].sort((a, b) => b.score - a.score);
  const groupSize = Math.max(1, Math.floor(byScoreDesc.length * DISCRIMINATION_GROUP_RATIO));
  const upper = byScoreDesc.slice(0, groupSize);
  const lower = byScoreDesc.slice(byScoreDesc.length - groupSize);

  const groupRate = (group: readonly GradedAttempt[], questionId: string): number => {
    let seen = 0;
    let correct = 0;
    for (const item of group) {
      if (item.questionIds.includes(questionId)) {
        seen += 1;
        if (item.correctQuestionIds.has(questionId)) {
          correct += 1;
        }
      }
    }
    return seen === 0 ? 0 : correct / seen;
  };

  const stats: QuestionStat[] = [];
  for (const [questionId, entry] of totals) {
    const difficultyIndex = entry.correct / entry.attempts;
    stats.push({
      questionId,
      attemptsCount: entry.attempts,
      correctCount: entry.correct,
      difficultyIndex: round3(difficultyIndex),
      failureRate: round3(1 - difficultyIndex),
      discriminationIndex: round3(groupRate(upper, questionId) - groupRate(lower, questionId)),
    });
  }
  return stats;
}

export function computeQuizAnalytics(
  attempts: readonly AnalyticsAttemptInput[],
): QuizAnalyticsResult {
  const attemptsCount = attempts.length;
  const scores = attempts.map((a) => a.scorePercentage).sort((a, b) => a - b);
  const times = attempts.map((a) => a.timeSpentSeconds).sort((a, b) => a - b);
  const passedCount = attempts.filter((a) => a.passed).length;

  return {
    attemptsCount,
    passedCount,
    passRate: attemptsCount === 0 ? 0 : round3(passedCount / attemptsCount),
    averageScore: average(scores),
    scoreDistribution: buildDistribution(scores),
    scorePercentiles: {
      p50: percentile(scores, 50),
      p75: percentile(scores, 75),
      p90: percentile(scores, 90),
    },
    timeSpentSeconds: {
      average: average(times),
      p50: percentile(times, 50),
      p90: percentile(times, 90),
    },
    questions: buildQuestionStats(attempts),
  };
}