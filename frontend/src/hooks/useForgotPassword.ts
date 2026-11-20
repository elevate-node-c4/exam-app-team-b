import { useMutation } from "@tanstack/react-query";
import { forgotPasswordRequest } from "../api/auth.api";
import type { ApiRequestError } from "../api/http";
import type {
  ForgotPasswordRequestBody,
  MessageResponseData,
} from "../types/auth.types";

export function useForgotPassword() {
  return useMutation<
    MessageResponseData,
    ApiRequestError,
    ForgotPasswordRequestBody
  >({
    mutationFn: forgotPasswordRequest,
  });
}
