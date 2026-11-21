import * as z from "zod";

import {createQuizSchema,updateQuizSchema,getQuizSchema,listQuizzesSchema,deleteQuizSchema} from "./quiz.validation";

export type CreateQuizDto = z.infer<typeof createQuizSchema.body>;

export type UpdateQuizDto = z.infer<typeof updateQuizSchema.body>;

export type GetQuizDto = z.infer<typeof getQuizSchema.params>;

export type ListQuizzesDto = z.infer<typeof listQuizzesSchema.query>;

export type DeleteQuizDto = z.infer<typeof deleteQuizSchema.params>;