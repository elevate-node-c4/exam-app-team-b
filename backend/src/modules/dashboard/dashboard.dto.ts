import { z } from "zod";

export const historyQuerySchema = z
  .object({
    page: z.coerce.number().int().min(1).max(100000).default(1),
    limit: z.coerce.number().int().min(1).max(100).default(10),
  })
  .strip();

export const analyticsParamsSchema = z
  .object({
    quizId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid quiz ID"),
  })
  .strip();

export type HistoryQueryDto = z.infer<typeof historyQuerySchema>;
export type AnalyticsParamsDto = z.infer<typeof analyticsParamsSchema>;