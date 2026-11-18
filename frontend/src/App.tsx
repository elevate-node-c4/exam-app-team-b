import { Navigate, Route, Routes } from "react-router-dom";

import ProtectedRoute from "./routes/ProtectedRoute";

import MainLayout from "./layouts/MainLayout";
export default function App() {
  return (
    <Routes>
      {/* Public Auth Routes */}

      {/* Protected Routes */}
      <Route element={<ProtectedRoute />}>
        <Route element={<MainLayout />}></Route>
      </Route>
      {/* Catch-all: redirect unknown URLs to "/" */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
