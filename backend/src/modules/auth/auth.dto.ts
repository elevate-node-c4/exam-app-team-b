import { z } from "zod";
import type { Role } from "./auth.model";

// ---------- Validation (what may come IN) ----------

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
const PASSWORD_MESSAGE =
  "Password must be at least 8 characters and include uppercase, lowercase, and a number";

export const strongPasswordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .regex(PASSWORD_REGEX, PASSWORD_MESSAGE);

export const registerBodySchema = z
  .object({
    firstName: z.string().trim().min(1, "First name is required").max(60),
    lastName: z.string().trim().min(1, "Last name is required").max(60),
    email: z.string().trim().toLowerCase().email("Valid email is required"),
    password: strongPasswordSchema,
    confirmPassword: z.string().min(8, "Password confirmation is required"),
    phone: z.string().trim().min(6).max(20).optional(),
    avatarUrl: z
      .string()
      .trim()
      .url("Avatar URL must be a valid URL")
      .optional(),
  })
  .strip()
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export const loginBodySchema = z
  .object({
    email: z.string().trim().toLowerCase().email("Valid email is required"),
    password: z.string().min(1, "Password is required"),
  })
  .strip();

export const forgotPasswordBodySchema = z
  .object({
    email: z.string().trim().toLowerCase().email("Valid email is required"),
  })
  .strip();
export const verifyResetCodeBodySchema = z
  .object({
    email: z.string().trim().toLowerCase().email("Valid email is required"),
    otp: z
      .string()
      .trim()
      .regex(/^\d{6}$/, "Reset code must be exactly 6 digits"),
  })
  .strip();

export const resetPasswordBodySchema = z
  .object({
    email: z.string().trim().toLowerCase().email("Valid email is required"),
    newPassword: strongPasswordSchema,
    confirmPassword: z.string().min(8, "Password confirmation is required"),
  })
  .strip()
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export type ResetPasswordBodyDto = z.infer<typeof resetPasswordBodySchema>;
export type VerifyResetCodeBodyDto = z.infer<typeof verifyResetCodeBodySchema>;
export type RegisterBodyDto = z.infer<typeof registerBodySchema>;
export type ForgotPasswordBodyDto = z.infer<typeof forgotPasswordBodySchema>;
export type LoginBodyDto = z.infer<typeof loginBodySchema>;
// ---------- Response (what may go OUT) ----------

export interface UserResponseDto {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string;
  avatarUrl?: string;
  role: Role;
  createdAt: string;
  updatedAt: string;
}

export interface AuthSuccessDto {
  accessToken: string;
  user: UserResponseDto;
}

export interface UserDtoSource {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  phone?: string | undefined;
  avatarUrl?: string | undefined;
  role: Role;
  createdAt: Date;
  updatedAt: Date;
}

export function toUserResponseDto(user: UserDtoSource): UserResponseDto {
  return {
    id: user.id,
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    ...(user.phone !== undefined ? { phone: user.phone } : {}),
    ...(user.avatarUrl !== undefined ? { avatarUrl: user.avatarUrl } : {}),
    role: user.role,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}
