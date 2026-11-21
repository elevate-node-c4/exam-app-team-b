import { useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import type { ApiRequestError } from "../../api/http";
import TextField from "../../components/auth/TextField";
import { useLogin } from "../../hooks/useLogin";
import AuthLayout from "../../layouts/AuthLayout";

interface LoginFormValues {
  email: string;
  password: string;
}

type FormErrors = Partial<Record<keyof LoginFormValues, string>>;

const INITIAL_VALUES: LoginFormValues = {
  email: "",
  password: "",
};

function validate(values: LoginFormValues): FormErrors {
  const errors: FormErrors = {};
  if (!/^\S+@\S+\.\S+$/.test(values.email.trim())) {
    errors.email = "Valid email is required";
  }
  if (!values.password) {
    errors.password = "Password is required";
  }
  return errors;
}

function mapServerErrors(error: ApiRequestError): FormErrors {
  const mapped: FormErrors = {};
  for (const detail of error.details) {
    const field = detail.field.replace("body.", "") as keyof LoginFormValues;
    if (field in INITIAL_VALUES && !mapped[field]) {
      mapped[field] = detail.message;
    }
  }
  return mapped;
}

export default function SignInPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const passwordResetSucceeded = searchParams.get("reset") === "success";
  const loginMutation = useLogin();

  const [values, setValues] = useState<LoginFormValues>(INITIAL_VALUES);
  const [clientErrors, setClientErrors] = useState<FormErrors>({});

  const serverErrors = loginMutation.error
    ? mapServerErrors(loginMutation.error)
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

    loginMutation.mutate(
      {
        email: values.email.trim(),
        password: values.password,
      },
      {
        onSuccess: (data) => {
          // Decision D3: frontend routes by user.role
          navigate(data.user.role === "admin" ? "/admin" : "/", {
            replace: true,
          });
        },
      },
    );
  }

  const bannerMessage =
    loginMutation.error && !hasFieldErrors
      ? loginMutation.error.status === 401
        ? "Invalid email or password"
        : loginMutation.error.status === 429
          ? "Too many login attempts. Please try again later."
          : loginMutation.error.status === 0
            ? "Cannot reach the server. Check your connection."
            : "Something went wrong. Please try again."
      : null;

  return (
    <AuthLayout>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <h1 className="mb-1 text-2xl font-bold text-[#111827]">Sign in</h1>

        {passwordResetSucceeded && !bannerMessage ? (
          <p
            role="status"
            className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"
          >
            Your password has been reset. Sign in with your new password.
          </p>
        ) : null}

        {bannerMessage ? (
          <p
            role="alert"
            className="rounded-lg border border-[#F04438]/30 bg-red-50 p-3 text-sm text-[#F04438]"
          >
            {bannerMessage}
          </p>
        ) : null}

        <TextField
          label="Email Address"
          name="email"
          type="email"
          placeholder="student@elevate.edu"
          value={values.email}
          error={errors.email}
          autoComplete="email"
          onChange={handleChange}
        />

        <div className="flex flex-col gap-2">
          <TextField
            label="Password"
            name="password"
            type="password"
            placeholder="Password"
            value={values.password}
            error={errors.password}
            autoComplete="current-password"
            onChange={handleChange}
          />
          <div className="flex justify-end">
            <Link
              to="/forgot-password"
              className="text-sm font-medium text-[#4461F2] hover:underline"
            >
              Recover Password ?
            </Link>
          </div>
        </div>

        <button
          type="submit"
          disabled={loginMutation.isPending}
          className="mt-2 h-12 w-full rounded-full bg-[#4461F2] text-sm font-medium text-white shadow-[0_18px_30px_rgba(68,97,242,0.25)] transition hover:bg-[#3651d9] disabled:opacity-60"
        >
          {loginMutation.isPending ? "Signing in..." : "Sign in"}
        </button>

        <p className="text-center text-sm text-[#4B5563]">
          Don&apos;t have an account?{" "}
          <Link
            to="/register"
            className="font-medium text-[#4461F2] hover:underline"
          >
            Register
          </Link>
        </p>
      </form>
    </AuthLayout>
  );
}
