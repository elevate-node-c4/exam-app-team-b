import { useEffect } from "react";
import { fetchCurrentUser } from "../api/auth.api";
import { useAuthStore } from "../store/auth.store";

/** Runs once on app startup to resolve status: "unknown" -> "authenticated" | "guest". */
export function useAuthBootstrap(): void {
  const status = useAuthStore((state) => state.status);
  const setAuth = useAuthStore((state) => state.setAuth);
  const clearAuth = useAuthStore((state) => state.clearAuth);

  useEffect(() => {
    if (status !== "unknown") return;

    let active = true;
    fetchCurrentUser()
      .then((data) => {
        if (active) setAuth(data.user);
      })
      .catch(() => {
        if (active) clearAuth();
      });

    return () => {
      active = false;
    };
  }, [status, setAuth, clearAuth]);
}
