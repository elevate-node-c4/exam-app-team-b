import type { ReactNode } from "react";
import { Link, useLocation } from "react-router-dom";

interface AuthLayoutProps {
  children: ReactNode;
}

export default function AuthLayout({ children }: AuthLayoutProps) {
  const { pathname } = useLocation();
  const isRegister = pathname === "/register";
  const isLogin = pathname === "/login";

  return (
    <div className="grid min-h-screen grid-cols-1 bg-white lg:grid-cols-2">
      {/* Left Hero Panel (#F0F4FC from screens_SVG.txt) */}
      <aside className="hidden flex-col justify-center rounded-r-[80px] bg-[#F0F4FC] px-16 py-12 shadow-[0_5px_100px_rgba(0,0,0,0.08)] lg:flex">
        <div className="mx-auto max-w-md space-y-6">
          <h2 className="text-5xl font-bold leading-tight text-[#111827]">
            Welcome to <span className="block text-[#4461F2]">Elevate</span>
          </h2>
          <p className="text-base leading-relaxed text-[#4B5563]">
            Quidem autem voluptatibus qui quaerat aspernatur architecto natus.
          </p>
          <img
            src="/auth-hero.svg"
            alt="Elevate exam illustration"
            className="mt-6 w-full max-w-97.5"
          />
        </div>
      </aside>

      {/* Right Panel: Top Nav + Centered 410px Form */}
      <div className="flex flex-col px-6 py-8 sm:px-14">
        <header className="flex items-center justify-end gap-6 text-sm font-medium">
          <Link
            to="/login"
            className={
              isLogin
                ? "rounded-full border border-[#DBEAFE] bg-[#F0F4FC] px-5 py-2 text-[#4461F2]"
                : "text-[#4461F2] hover:underline"
            }
          >
            Sign in
          </Link>
          <Link
            to="/register"
            className={
              isRegister
                ? "rounded-full border border-[#DBEAFE] bg-[#F0F4FC] px-5 py-2 text-[#4461F2]"
                : "rounded-full border border-[#E0E0E9] px-5 py-2 text-[#4461F2] hover:bg-[#F0F4FC]"
            }
          >
            Register
          </Link>
        </header>

        <main className="mx-auto flex w-full max-w-102.5 flex-1 flex-col justify-center py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
