
import { z } from "zod";
import { Types } from "mongoose";

const mongoIdSchema = z.string().refine(
    (value) => Types.ObjectId.isValid(value),
    {
        message: "Invalid ID",
    },
);

export const createQuizSchema = {
    body: z.object({
        title: z.string().trim().min(1, "Title is required").max(150),
        description: z.string().trim().min(1, "Description is required").max(1000),
        category: z.string().trim().min(1).max(100).optional(),
        imageUrl: z.string().trim().url("Image URL must be a valid URL"),
        durationMinutes: z.number().int().min(1),
        passingScorePercentage: z.number().int().min(0).max(100).default(50),
        instructions: z.array(z.string().trim().min(1).max(300)).max(20).default([]),
    }).strict(),

    params: z.object({
        diplomaId: mongoIdSchema,
    }),
};

export const updateQuizSchema = {
    body: z.object({
        title: z.string().trim().min(1).max(150).optional(),
        description: z.string().trim().min(1).max(1000).optional(),
        category: z.string().trim().min(1).max(100).optional(),
        imageUrl: z.string().trim().url().optional(),
        durationMinutes: z.number().int().min(1).optional(),
        passingScorePercentage: z.number().int().min(0).max(100).optional(),
        instructions: z.array(z.string().trim().min(1).max(300)).optional(),
        isPublished: z.boolean().optional(),
    })
        .strict()
        .refine((data) => Object.keys(data).length > 0, {
            message: "At least one field must be provided",
        }),

    params: z.object({
        quizId: mongoIdSchema,
    }),
};

export const getQuizSchema = {
    params: z.object({
        quizId: mongoIdSchema,
    }),
};

export const listQuizzesSchema = {
    params: z.object({
        diplomaId: mongoIdSchema,
    }),

    query: z.object({
        page: z.coerce.number().int().min(1).max(100000).default(1),
        limit: z.coerce.number().int().min(1).max(100).default(10),
        category: z.string().trim().min(1).optional(),
        search: z.string().trim().min(1).max(100).optional(),
    }),
};

export const deleteQuizSchema = {
    params: z.object({
        quizId: mongoIdSchema,
    }),
};
