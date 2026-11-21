import { useState, type ChangeEvent, type FormEvent } from "react";
import { Link } from "react-router-dom";
import type { ApiRequestError } from "../../api/http";
import TextField from "../../components/auth/TextField";
import { useForgotPassword } from "../../hooks/useForgotPassword";
import AuthLayout from "../../layouts/AuthLayout";

function extractEmailError(error: ApiRequestError): string | undefined {
  for (const detail of error.details) {
    if (detail.field.replace("body.", "") === "email") {
      return detail.message;
    }
  }
  return undefined;
}

export default function ForgotPasswordPage() {
  const forgotMutation = useForgotPassword();

  const [email, setEmail] = useState("");
  const [submittedEmail, setSubmittedEmail] = useState("");
  const [clientError, setClientError] = useState<string | undefined>(undefined);

  const serverEmailError = forgotMutation.error
    ? extractEmailError(forgotMutation.error)
    : undefined;
  const emailError = clientError ?? serverEmailError;

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    setEmail(event.target.value);
    setClientError(undefined);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const normalizedEmail = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      setClientError("Valid email is required");
      return;
    }

    setSubmittedEmail(normalizedEmail);
    forgotMutation.mutate({ email: normalizedEmail });
  }

  function handleResetForm() {
    forgotMutation.reset();
    setClientError(undefined);
  }

  const bannerMessage =
    forgotMutation.error && !emailError
      ? forgotMutation.error.status === 429
        ? "Too many reset requests. Please try again later."
        : forgotMutation.error.status === 0
          ? "Cannot reach the server. Check your connection."
          : "Something went wrong. Please try again."
      : null;

  return (
    <AuthLayout>
      {forgotMutation.isSuccess ? (
        <div className="flex flex-col gap-5">
          <div className="space-y-2">
            <h1 className="text-2xl font-bold text-[#111827]">
              Check your email
            </h1>
            <p className="text-sm leading-relaxed text-[#4B5563]">
              {forgotMutation.data.message}
            </p>
          </div>

          <div
            role="status"
            className="rounded-xl border border-[#DBEAFE] bg-[#F0F4FC] p-4 text-sm text-[#1E3A8A]"
          >
            We sent a 6-digit verification code to{" "}
            <span className="font-semibold">{submittedEmail}</span> if an
            account exists for that address.
          </div>

          <Link
            to={`/verify-code?email=${encodeURIComponent(submittedEmail)}`}
            className="mt-1 flex h-12 w-full items-center justify-center rounded-full bg-[#4461F2] text-sm font-medium text-white shadow-[0_18px_30px_rgba(68,97,242,0.25)] transition hover:bg-[#3651d9]"
          >
            Enter Verification Code
          </Link>

          <div className="flex items-center justify-between text-sm text-[#4B5563]">
            <button
              type="button"
              onClick={handleResetForm}
              className="font-medium text-[#4461F2] hover:underline"
            >
              Try another email
            </button>
            <Link
              to="/login"
              className="font-medium text-[#4461F2] hover:underline"
            >
              Back to Sign in
            </Link>
          </div>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
          <div className="space-y-1">
            <h1 className="text-2xl font-bold text-[#111827]">
              Forgot your password?
            </h1>
            <p className="text-sm text-[#4B5563]">
              Don&apos;t worry, we will help you recover your account.
            </p>
          </div>

          {bannerMessage ? (
            <p
              role="alert"
              className="rounded-lg border border-[#F04438]/30 bg-red-50 p-3 text-sm text-[#F04438]"
            >
              {bannerMessage}
            </p>
          ) : null}

          <div className="flex flex-col gap-2">
            <TextField
              label="Email Address"
              name="email"
              type="email"
              placeholder="Enter Email"
              value={email}
              error={emailError}
              autoComplete="email"
              onChange={handleChange}
            />
            <div className="flex justify-end">
              <Link
                to="/login"
                className="text-sm font-medium text-[#4461F2] hover:underline"
              >
                Remember your password? Sign in
              </Link>
            </div>
          </div>

          <button
            type="submit"
            disabled={forgotMutation.isPending}
            className="mt-2 h-12 w-full rounded-full bg-[#4461F2] text-sm font-medium text-white shadow-[0_18px_30px_rgba(68,97,242,0.25)] transition hover:bg-[#3651d9] disabled:opacity-60"
          >
            {forgotMutation.isPending ? "Sending code..." : "Send Reset Code"}
          </button>

          <p className="text-center text-sm text-[#4B5563]">
            Don&apos;t have an account?{" "}
            <Link
              to="/register"
              className="font-medium text-[#4461F2] hover:underline"
            >
              Create Account
            </Link>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}
