import { Navigate, Outlet } from "react-router-dom";
import { useAuthStore } from "../store/auth.store";
import type { Role } from "../types/auth.types";

interface ProtectedRouteProps {
  allowedRoles?: readonly Role[];
}

export default function ProtectedRoute({ allowedRoles }: ProtectedRouteProps) {
  const status = useAuthStore((state) => state.status);
  const user = useAuthStore((state) => state.user);

  if (status === "unknown") {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#f0f4f3] text-sm text-[#4B5563]">
        Checking session...
      </div>
    );
  }

  if (status === "guest" || !user) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
