import { z } from "zod";

export const submitAttemptBodySchema = z
  .object({
    answers: z
      .array(
        z
          .object({
            questionId: z
              .string()
              .regex(/^[a-f\d]{24}$/i, "Invalid question ID"),
            selectedOptionIds: z.array(z.string().trim().min(1)),
          })
          .strip(),
      )
      .min(1)
      .superRefine((answers, ctx) => {
        const seenQuestionIds = new Set<string>();

        for (let index = 0; index < answers.length; index++) {
          const answer = answers[index];
          if (!answer) continue;

          if (seenQuestionIds.has(answer.questionId)) {
            ctx.addIssue({
              code: z.ZodIssueCode.custom,
              message: "Duplicate questionId",
              path: [index, "questionId"],
            });
          }

          seenQuestionIds.add(answer.questionId);
        }
      }),
  })
  .strip();

export const quizIdParamsSchema = z
  .object({
    quizId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid quiz ID"),
  })
  .strip();

export const attemptIdParamsSchema = z
  .object({
    attemptId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid attempt ID"),
  })
  .strip();

export type SubmitAttemptBodyDto = z.infer<typeof submitAttemptBodySchema>;
export type QuizIdParamsDto = z.infer<typeof quizIdParamsSchema>;
export type AttemptIdParamsDto = z.infer<typeof attemptIdParamsSchema>;
