// Mirrors the backend contract (auth.dto.ts). Keep these in sync by hand.

export type Role = "student" | "admin";

export interface AuthUser {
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

export type AuthStatus = "unknown" | "authenticated" | "guest";

// ----- Envelopes (README section 3.A) -----

export interface ApiSuccess<T> {
  success: true;
  data: T;
}

export interface ApiErrorDetail {
  field: string; // e.g. "body.email"
  message: string;
}

export interface ApiErrorBody {
  success: false;
  error: {
    code: string;
    message: string;
    details?: ApiErrorDetail[];
  };
}

// ----- Register -----

export interface RegisterRequestBody {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  confirmPassword: string;
  phone?: string;
}
// ----- Login -----
export interface LoginRequestBody {
  email: string;
  password: string;
}
export interface AuthSuccessData {
  accessToken: string;
  user: AuthUser;
}
// ----- Session (/me & /logout) -----
export interface MeResponseData {
  user: AuthUser;
}
export interface MessageResponseData {
  message: string;
}

// ----- Password Reset -----
export interface ForgotPasswordRequestBody {
  email: string;
}

export interface VerifyResetCodeRequestBody {
  email: string;
  otp: string;
}

export interface ResetPasswordRequestBody {
  email: string;
  newPassword: string;
  confirmPassword: string;
}
