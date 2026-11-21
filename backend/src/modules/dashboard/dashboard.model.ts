export const HISTORY_ATTEMPT_STATUSES = ["SUBMITTED", "EXPIRED"] as const;
export type HistoryAttemptStatus = (typeof HISTORY_ATTEMPT_STATUSES)[number];

export interface DashboardProfile {
  firstName: string;
  lastName: string;
  avatarUrl: string | null;
}

export interface DashboardKpis {
  quizzesPassed: number;
  fastestTimeSeconds: number | null;
  totalCorrectAnswers: number;
}

export interface DashboardKpisAggregateResult {
  quizzesPassed: number;
  fastestTimeSeconds: number | null;
  totalCorrectAnswers: number;
}

export interface StudentDashboard extends DashboardKpis {
  profile: DashboardProfile;
  diplomasPreview?: unknown[];
}

export interface QuizHistoryItem {
  attemptId: string;
  quizId: string;
  quizTitle: string;
  quizImageUrl: string;
  questionsCount: number;
  durationMinutes: number;
  correctCount: number;
  scorePercentage: number;
  passed: boolean;
  timeSpentSeconds: number;
  submittedAt: Date;
}

export interface QuizHistoryQuery {
  page: number;
  limit: number;
}

export interface QuizHistoryPage {
  items: QuizHistoryItem[];
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}
