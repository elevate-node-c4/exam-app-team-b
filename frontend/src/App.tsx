import { Navigate, Route, Routes } from "react-router-dom";

import { useAuthBootstrap } from "./hooks/useAuthBootstrap";
import MainLayout from "./layouts/MainLayout";
import HomePage from "./pages/HomePage";
import QuizzesPage from "./pages/QuizzesPage";
import ForgotPasswordPage from "./pages/auth/ForgotPasswordPage";
import SetPasswordPage from "./pages/auth/SetPasswordPage";
import SignInPage from "./pages/auth/SignInPage";
import SignUpPage from "./pages/auth/SignUpPage";
import VerifyCodePage from "./pages/auth/VerifyCodePage";
import ProtectedRoute from "./routes/ProtectedRoute";

export default function App() {
  useAuthBootstrap();

  return (
    <Routes>
      {/* Public Auth Routes */}
      <Route path="/login" element={<SignInPage />} />
      <Route path="/register" element={<SignUpPage />} />
      <Route path="/forgot-password" element={<ForgotPasswordPage />} />
      <Route path="/verify-code" element={<VerifyCodePage />} />
      <Route path="/reset-password" element={<SetPasswordPage />} />

      {/* Protected Routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}>
          <Route index element={<HomePage />} />
          <Route path="/quizzes" element={<QuizzesPage />} />
          <Route
            path="/history"
            element={
              <div className="mx-auto max-w-5xl py-4">
                <h1 className="text-2xl font-bold text-[#0F0F0F]">
                  Quiz History
                </h1>
                <p className="mt-2 text-sm text-[#696F79]">
                  Your completed quizzes will appear here once the Results API
                  is connected.
                </p>
              </div>
            }
          />
          <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
            <Route
              path="/admin"
              element={
                <div className="mx-auto max-w-5xl py-4 text-lg font-medium">
                  Admin Dashboard
                </div>
              }
            />
          </Route>
        </Route>
      </Route>

      {/* Catch-all: redirect unknown URLs to "/" */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
