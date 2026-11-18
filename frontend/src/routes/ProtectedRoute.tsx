import { Navigate, Outlet } from "react-router-dom";
import { useAuthStore } from "../store/auth.store";
export default function ProtectedRoute() {
  const status = useAuthStore((state) => state.status);
  if (status === "guest") {
    return <Navigate to="/login" replace />;
  }
  return <Outlet />;
}
