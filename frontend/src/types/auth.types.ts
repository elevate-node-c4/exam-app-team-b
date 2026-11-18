export interface AuthUser {
  employee_id: number;
  name: string;
  email: string;
  is_admin: boolean;
}

export interface LoginRequestBody {
  email: string;
  password: string;
}

export interface LoginSuccessResponse {
  status: string;
  data: {
    user: AuthUser;
  };
}

export interface ForgotPasswordRequestBody {
  email: string;
}

export type AuthStatus = "unknown" | "authenticated" | "guest";

export interface ResetPasswordRequestBody {
  token: string;
  newPassword: string;
  confirmPassword: string;
}
