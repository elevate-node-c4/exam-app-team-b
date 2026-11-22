import { Types, type PipelineStage } from "mongoose";
import { HISTORY_ATTEMPT_STATUSES } from "./dashboard.model";


export function buildStudentKpisPipeline(studentId: string): PipelineStage[] {
  return [
    {
      $match: {
        studentId: new Types.ObjectId(studentId),
        status: "SUBMITTED",
      },
    },
    {
      $group: {
        _id: null,
        quizzesPassed: { $sum: { $cond: ["$passed", 1, 0] } },
        totalCorrectAnswers: { $sum: "$correctCount" },
        // $min ignores nulls -> only passed attempts count; all-null => null
        fastestTimeSeconds: {
          $min: { $cond: ["$passed", "$timeSpentSeconds", null] },
        },
      },
    },
    { $project: { _id: 0 } },
  ];
}

export function buildHistoryFilter(studentId: string) {
  return {
    studentId: new Types.ObjectId(studentId),
    status: { $in: [...HISTORY_ATTEMPT_STATUSES] },
  };
}

export const HISTORY_SORT = { submittedAt: -1, _id: -1 } as const;