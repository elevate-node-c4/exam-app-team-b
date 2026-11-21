import { useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import type { ApiRequestError } from "../../api/http";
import TextField from "../../components/auth/TextField";
import { useResetPassword } from "../../hooks/useResetPassword";
import AuthLayout from "../../layouts/AuthLayout";

interface ResetFormValues {
  email: string;
  newPassword: string;
  confirmPassword: string;
}

type FormErrors = Partial<Record<keyof ResetFormValues, string>>;

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

function validate(values: ResetFormValues): FormErrors {
  const errors: FormErrors = {};
  if (!/^\S+@\S+\.\S+$/.test(values.email.trim())) {
    errors.email = "Valid email is required";
  }
  if (!PASSWORD_REGEX.test(values.newPassword)) {
    errors.newPassword =
      "Password must be at least 8 characters and include uppercase, lowercase, and a number";
  }
  if (values.confirmPassword !== values.newPassword) {
    errors.confirmPassword = "Passwords do not match";
  }
  return errors;
}

function mapServerErrors(error: ApiRequestError): FormErrors {
  const mapped: FormErrors = {};
  for (const detail of error.details) {
    const field = detail.field.replace("body.", "") as keyof ResetFormValues;
    if (
      (field === "email" ||
        field === "newPassword" ||
        field === "confirmPassword") &&
      !mapped[field]
    ) {
      mapped[field] = detail.message;
    }
  }
  return mapped;
}

export default function SetPasswordPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialEmail = searchParams.get("email")?.trim() ?? "";

  const resetMutation = useResetPassword();

  const [values, setValues] = useState<ResetFormValues>({
    email: initialEmail,
    newPassword: "",
    confirmPassword: "",
  });
  const [clientErrors, setClientErrors] = useState<FormErrors>({});

  const serverErrors = resetMutation.error
    ? mapServerErrors(resetMutation.error)
    : {};
  const errors: FormErrors = { ...serverErrors, ...clientErrors };
  const hasFieldErrors = Object.keys(errors).length > 0;

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const { name, value } = event.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    setClientErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const found = validate(values);
    setClientErrors(found);
    if (Object.keys(found).length > 0) return;

    resetMutation.mutate(
      {
        email: values.email.trim().toLowerCase(),
        newPassword: values.newPassword,
        confirmPassword: values.confirmPassword,
      },
      {
        onSuccess: () => {
          navigate("/login?reset=success", { replace: true });
        },
      },
    );
  }

  const bannerMessage =
    resetMutation.error && !hasFieldErrors
      ? resetMutation.error.status === 400
        ? resetMutation.error.message ||
          "Reset session is invalid or expired. Please request a new code."
        : resetMutation.error.status === 429
          ? "Too many password reset attempts. Please try again later."
          : resetMutation.error.status === 0
            ? "Cannot reach the server. Check your connection."
            : "Something went wrong. Please try again."
      : null;

  return (
    <AuthLayout>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-[#111827]">Set a Password</h1>
          <p className="text-sm text-[#4B5563]">
            Create a new strong password for your account.
          </p>
        </div>

        {bannerMessage ? (
          <div
            role="alert"
            className="rounded-lg border border-[#F04438]/30 bg-red-50 p-3 text-sm text-[#F04438]"
          >
            <p>{bannerMessage}</p>
            {resetMutation.error?.status === 400 ? (
              <Link
                to="/forgot-password"
                className="mt-1 inline-block font-medium text-[#4461F2] hover:underline"
              >
                Request a new reset code
              </Link>
            ) : null}
          </div>
        ) : null}

        {!initialEmail ? (
          <TextField
            label="Email Address"
            name="email"
            type="email"
            placeholder="Enter Email"
            value={values.email}
            error={errors.email}
            autoComplete="email"
            onChange={handleChange}
          />
        ) : null}

        <TextField
          label="New Password"
          name="newPassword"
          type="password"
          placeholder="Create Password"
          value={values.newPassword}
          error={errors.newPassword}
          autoComplete="new-password"
          onChange={handleChange}
        />

        <TextField
          label="Confirm Password"
          name="confirmPassword"
          type="password"
          placeholder="Re-enter Password"
          value={values.confirmPassword}
          error={errors.confirmPassword}
          autoComplete="new-password"
          onChange={handleChange}
        />

        <button
          type="submit"
          disabled={resetMutation.isPending}
          className="mt-2 h-12 w-full rounded-full bg-[#4461F2] text-sm font-medium text-white shadow-[0_18px_30px_rgba(68,97,242,0.25)] transition hover:bg-[#3651d9] disabled:opacity-60"
        >
          {resetMutation.isPending ? "Updating password..." : "Set Password"}
        </button>

        <p className="text-center text-sm text-[#4B5563]">
          Remember your password?{" "}
          <Link
            to="/login"
            className="font-medium text-[#4461F2] hover:underline"
          >
            Sign in
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
