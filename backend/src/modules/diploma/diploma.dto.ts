import { z } from "zod";

export const createDiplomaSchema = z.object({
  title: z.string().min(1, "Title is required").trim(),
  description: z.string().min(1, "Description is required").trim(),
  imageUrl: z.string().url("Invalid URL format").trim(),
});

export const updateDiplomaSchema = createDiplomaSchema.partial();

export const idParamSchema = z.object({
  id: z.string().min(1, "ID is required").length(24, "ID must be 24 characters long").regex(/^[0-9a-fA-F]+$/, "ID must be a valid hexadecimal string"),
});

export const getAllDiplomasSchema = z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(10),
    search: z.string().trim().optional(),
});

export type CreateDiplomaDTO = z.infer<typeof createDiplomaSchema>;
export type UpdateDiplomaDTO = z.infer<typeof updateDiplomaSchema>;
export type IdParamDTO = z.infer<typeof idParamSchema>;
export type GetAllDiplomasDTO = z.infer<typeof getAllDiplomasSchema>;