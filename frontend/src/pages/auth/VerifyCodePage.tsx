import { useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import type { ApiRequestError } from "../../api/http";
import TextField from "../../components/auth/TextField";
import { useForgotPassword } from "../../hooks/useForgotPassword";
import { useVerifyResetCode } from "../../hooks/useVerifyResetCode";
import AuthLayout from "../../layouts/AuthLayout";

function extractFieldError(
  error: ApiRequestError,
  fieldName: "email" | "otp",
): string | undefined {
  for (const detail of error.details) {
    if (detail.field.replace("body.", "") === fieldName) {
      return detail.message;
    }
  }
  return undefined;
}

export default function VerifyCodePage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialEmail = searchParams.get("email")?.trim() ?? "";

  const verifyMutation = useVerifyResetCode();
  const resendMutation = useForgotPassword();

  const [email, setEmail] = useState(initialEmail);
  const [otp, setOtp] = useState("");
  const [clientErrors, setClientErrors] = useState<{
    email?: string;
    otp?: string;
  }>({});
  const [resendNotice, setResendNotice] = useState<string | null>(null);

  const serverEmailError = verifyMutation.error
    ? extractFieldError(verifyMutation.error, "email")
    : undefined;
  const serverOtpError = verifyMutation.error
    ? extractFieldError(verifyMutation.error, "otp")
    : undefined;

  const emailError = clientErrors.email ?? serverEmailError;
  const otpError = clientErrors.otp ?? serverOtpError;
  const hasFieldErrors = Boolean(emailError || otpError);

  function handleOtpChange(event: ChangeEvent<HTMLInputElement>) {
    const digitsOnly = event.target.value.replace(/\D/g, "").slice(0, 6);
    setOtp(digitsOnly);
    setClientErrors((prev) => ({ ...prev, otp: undefined }));
  }

  function handleEmailChange(event: ChangeEvent<HTMLInputElement>) {
    setEmail(event.target.value);
    setClientErrors((prev) => ({ ...prev, email: undefined }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setResendNotice(null);

    const normalizedEmail = email.trim().toLowerCase();
    const nextErrors: { email?: string; otp?: string } = {};

    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      nextErrors.email = "Valid email is required";
    }
    if (!/^\d{6}$/.test(otp)) {
      nextErrors.otp = "Enter the 6-digit reset code";
    }

    setClientErrors(nextErrors);
    if (nextErrors.email || nextErrors.otp) return;

    verifyMutation.mutate(
      { email: normalizedEmail, otp },
      {
        onSuccess: () => {
          navigate(
            `/reset-password?email=${encodeURIComponent(normalizedEmail)}`,
            { replace: true },
          );
        },
      },
    );
  }

  function handleResend() {
    const normalizedEmail = email.trim().toLowerCase();
    if (!/^\S+@\S+\.\S+$/.test(normalizedEmail)) {
      setClientErrors((prev) => ({
        ...prev,
        email: "Enter your email first to resend a code",
      }));
      return;
    }

    setResendNotice(null);
    verifyMutation.reset();
    resendMutation.mutate(
      { email: normalizedEmail },
      {
        onSuccess: (data) => {
          setResendNotice(data.message);
        },
      },
    );
  }

  const bannerMessage =
    verifyMutation.error && !hasFieldErrors
      ? verifyMutation.error.status === 400
        ? verifyMutation.error.message || "Invalid or expired reset code."
        : verifyMutation.error.status === 429
          ? verifyMutation.error.message ||
            "Too many failed attempts. Please request a new reset code."
          : verifyMutation.error.status === 0
            ? "Cannot reach the server. Check your connection."
            : "Something went wrong. Please try again."
      : resendMutation.error
        ? resendMutation.error.status === 429
          ? "Too many reset requests. Please try again later."
          : "Could not resend the code. Please try again."
        : null;

  return (
    <AuthLayout>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-[#313131]">Verify code</h1>
          {initialEmail ? (
            <p className="text-sm text-[#4B5563]">
              Enter the 6-digit code sent to{" "}
              <span className="font-medium text-[#111827]">{initialEmail}</span>
              .
            </p>
          ) : (
            <p className="text-sm text-[#4B5563]">
              Enter your email and the 6-digit verification code we sent you.
            </p>
          )}
        </div>

        {bannerMessage ? (
          <p
            role="alert"
            className="rounded-lg border border-[#F04438]/30 bg-red-50 p-3 text-sm text-[#F04438]"
          >
            {bannerMessage}
          </p>
        ) : null}

        {resendNotice ? (
          <p
            role="status"
            className="rounded-lg border border-[#DBEAFE] bg-[#F0F4FC] p-3 text-sm text-[#1E3A8A]"
          >
            {resendNotice}
          </p>
        ) : null}

        {!initialEmail ? (
          <TextField
            label="Email Address"
            name="email"
            type="email"
            placeholder="Enter Email"
            value={email}
            error={emailError}
            autoComplete="email"
            onChange={handleEmailChange}
          />
        ) : null}

        <div className="flex flex-col gap-2">
          <TextField
            label="Verification Code"
            name="otp"
            type="text"
            placeholder="Enter Code"
            value={otp}
            error={otpError}
            autoComplete="one-time-code"
            onChange={handleOtpChange}
          />
          <div className="flex justify-end text-sm text-[#313131]">
            <span>Didn&apos;t receive a code?&nbsp;</span>
            <button
              type="button"
              onClick={handleResend}
              disabled={resendMutation.isPending}
              className="font-medium text-[#4461F2] hover:underline disabled:opacity-60"
            >
              {resendMutation.isPending ? "Sending..." : "Resend"}
            </button>
          </div>
        </div>

        <button
          type="submit"
          disabled={verifyMutation.isPending}
          className="mt-2 h-12 w-full rounded-full bg-[#4461F2] text-sm font-medium text-white shadow-[0_18px_30px_rgba(68,97,242,0.25)] transition hover:bg-[#3651d9] disabled:opacity-60"
        >
          {verifyMutation.isPending ? "Verifying..." : "Verify"}
        </button>

        <p className="text-center text-sm text-[#4B5563]">
          Wrong email?{" "}
          <Link
            to="/forgot-password"
            className="font-medium text-[#4461F2] hover:underline"
          >
            Change email
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
