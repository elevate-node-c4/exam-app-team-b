import { useMutation } from "@tanstack/react-query";
import { verifyResetCodeRequest } from "../api/auth.api";
import type { ApiRequestError } from "../api/http";
import type {
  MessageResponseData,
  VerifyResetCodeRequestBody,
} from "../types/auth.types";

export function useVerifyResetCode() {
  return useMutation<
    MessageResponseData,
    ApiRequestError,
    VerifyResetCodeRequestBody
  >({
    mutationFn: verifyResetCodeRequest,
  });
}
