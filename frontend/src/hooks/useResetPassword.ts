import { useMutation } from "@tanstack/react-query";
import { resetPasswordRequest } from "../api/auth.api";
import type { ApiRequestError } from "../api/http";
import { useAuthStore } from "../store/auth.store";
import type {
  MessageResponseData,
  ResetPasswordRequestBody,
} from "../types/auth.types";

export function useResetPassword() {
  const clearAuth = useAuthStore((state) => state.clearAuth);

  return useMutation<
    MessageResponseData,
    ApiRequestError,
    ResetPasswordRequestBody
  >({
    mutationFn: resetPasswordRequest,
    onSuccess: () => {
      clearAuth();
    },
  });
}
