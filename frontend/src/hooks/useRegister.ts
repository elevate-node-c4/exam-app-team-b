import { useMutation } from "@tanstack/react-query";
import { registerRequest } from "../api/auth.api";
import type { ApiRequestError } from "../api/http";
import { useAuthStore } from "../store/auth.store";
import type { AuthSuccessData, RegisterRequestBody } from "../types/auth.types";

export function useRegister() {
  const setAuth = useAuthStore((state) => state.setAuth);

  return useMutation<AuthSuccessData, ApiRequestError, RegisterRequestBody>({
    mutationFn: registerRequest,
    onSuccess: (data) => {
      // The cookie is already set by the browser; the store only needs the user.
      setAuth(data.user);
    },
  });
}
