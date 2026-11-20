import type {
  AuthSuccessData,
  ForgotPasswordRequestBody,
  LoginRequestBody,
  MeResponseData,
  MessageResponseData,
  RegisterRequestBody,
  ResetPasswordRequestBody,
  VerifyResetCodeRequestBody,
} from "../types/auth.types";
import { getJson, postJson } from "./http";

export function registerRequest(
  body: RegisterRequestBody,
): Promise<AuthSuccessData> {
  return postJson<AuthSuccessData>("/auth/register", body);
}

export function loginRequest(body: LoginRequestBody): Promise<AuthSuccessData> {
  return postJson<AuthSuccessData>("/auth/login", body);
}

export function fetchCurrentUser(): Promise<MeResponseData> {
  return getJson<MeResponseData>("/auth/me");
}

export function logoutRequest(): Promise<MessageResponseData> {
  return postJson<MessageResponseData>("/auth/logout");
}

export function forgotPasswordRequest(
  body: ForgotPasswordRequestBody,
): Promise<MessageResponseData> {
  return postJson<MessageResponseData>("/auth/forgot-password", body);
}

export function verifyResetCodeRequest(
  body: VerifyResetCodeRequestBody,
): Promise<MessageResponseData> {
  return postJson<MessageResponseData>("/auth/verify-reset-code", body);
}

export function resetPasswordRequest(
  body: ResetPasswordRequestBody,
): Promise<MessageResponseData> {
  return postJson<MessageResponseData>("/auth/reset-password", body);
}
