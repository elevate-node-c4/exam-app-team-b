import { useMutation } from "@tanstack/react-query";
import { loginRequest } from "../api/auth.api";
import type { ApiRequestError } from "../api/http";
import { useAuthStore } from "../store/auth.store";
import type { AuthSuccessData, LoginRequestBody } from "../types/auth.types";

export function useLogin() {
  const setAuth = useAuthStore((state) => state.setAuth);

  return useMutation<AuthSuccessData, ApiRequestError, LoginRequestBody>({
    mutationFn: loginRequest,
    onSuccess: (data) => {
      // Browser stores the HttpOnly cookie automatically; Zustand only stores the user.
      setAuth(data.user);
    },
  });
}
