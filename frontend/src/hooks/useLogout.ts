import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";
import { logoutRequest } from "../api/auth.api";
import type { ApiRequestError } from "../api/http";
import { useAuthStore } from "../store/auth.store";
import type { MessageResponseData } from "../types/auth.types";

export function useLogout() {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const clearAuth = useAuthStore((state) => state.clearAuth);

  return useMutation<MessageResponseData, ApiRequestError, void>({
    mutationFn: logoutRequest,
    onSettled: () => {
      // Clear local auth + cached server data even if the token was already expired.
      clearAuth();
      queryClient.clear();
      navigate("/login", { replace: true });
    },
  });
}
