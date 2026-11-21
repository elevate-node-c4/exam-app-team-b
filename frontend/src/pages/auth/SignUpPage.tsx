import { useState, type ChangeEvent, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import type { ApiRequestError } from "../../api/http";
import TextField from "../../components/auth/TextField";
import { useRegister } from "../../hooks/useRegister";
import AuthLayout from "../../layouts/AuthLayout";

interface RegisterFormValues {
  firstName: string;
  lastName: string;
  email: string;
  password: string;
  confirmPassword: string;
  phone: string;
}

type FormErrors = Partial<Record<keyof RegisterFormValues, string>>;

const INITIAL_VALUES: RegisterFormValues = {
  firstName: "",
  lastName: "",
  email: "",
  password: "",
  confirmPassword: "",
  phone: "",
};

const PASSWORD_REGEX = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

// Fast feedback only. The server is still the source of truth.
function validate(values: RegisterFormValues): FormErrors {
  const errors: FormErrors = {};
  if (!values.firstName.trim()) errors.firstName = "First name is required";
  if (!values.lastName.trim()) errors.lastName = "Last name is required";
  if (!/^\S+@\S+\.\S+$/.test(values.email.trim())) {
    errors.email = "Valid email is required";
  }
  if (!PASSWORD_REGEX.test(values.password)) {
    errors.password =
      "At least 8 characters with uppercase, lowercase and a number";
  }
  if (values.password !== values.confirmPassword) {
    errors.confirmPassword = "Passwords do not match";
  }
  if (values.phone && (values.phone.length < 6 || values.phone.length > 20)) {
    errors.phone = "Phone must be 6-20 characters";
  }
  return errors;
}

// Turns the server's "body.email" details into per-field messages.
function mapServerErrors(error: ApiRequestError): FormErrors {
  const mapped: FormErrors = {};
  for (const detail of error.details) {
    const field = detail.field.replace("body.", "") as keyof RegisterFormValues;
    if (field in INITIAL_VALUES && !mapped[field])
      mapped[field] = detail.message;
  }
  if (error.code === "EMAIL_ALREADY_EXISTS") {
    mapped.email = "This email is already registered";
  }
  return mapped;
}

export default function SignUpPage() {
  const navigate = useNavigate();
  const registerMutation = useRegister();

  const [values, setValues] = useState<RegisterFormValues>(INITIAL_VALUES);
  const [clientErrors, setClientErrors] = useState<FormErrors>({});

  const serverErrors = registerMutation.error
    ? mapServerErrors(registerMutation.error)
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

    registerMutation.mutate(
      {
        firstName: values.firstName.trim(),
        lastName: values.lastName.trim(),
        email: values.email.trim(),
        password: values.password,
        confirmPassword: values.confirmPassword,
        ...(values.phone.trim() ? { phone: values.phone.trim() } : {}),
      },
      {
        onSuccess: (data) => {
          navigate(data.user.role === "admin" ? "/admin" : "/", {
            replace: true,
          });
        },
      },
    );
  }

  // Server problems that are not tied to one field (429, 500, network...).
  const bannerMessage =
    registerMutation.error && !hasFieldErrors
      ? registerMutation.error.status === 429
        ? "Too many attempts. Please try again later."
        : registerMutation.error.status === 0
          ? "Cannot reach the server. Check your connection."
          : "Something went wrong. Please try again."
      : null;

  return (
    <AuthLayout>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
        <h1 className="mb-1 text-2xl font-bold text-[#111827]">Sign up</h1>
        {bannerMessage ? (
          <p
            role="alert"
            className="rounded-lg border border-[#F04438]/30 bg-red-50 p-3 text-sm text-[#F04438]"
          >
            {bannerMessage}
          </p>
        ) : null}
        <div className="grid grid-cols-2 gap-3.5">
          <TextField
            label="First Name"
            name="firstName"
            placeholder="First Name"
            value={values.firstName}
            error={errors.firstName}
            autoComplete="given-name"
            onChange={handleChange}
          />
          <TextField
            label="Last Name"
            name="lastName"
            placeholder="Last Name"
            value={values.lastName}
            error={errors.lastName}
            autoComplete="family-name"
            onChange={handleChange}
          />
        </div>
        <TextField
          label="Email"
          name="email"
          type="email"
          placeholder="Email"
          value={values.email}
          error={errors.email}
          autoComplete="email"
          onChange={handleChange}
        />
        <TextField
          label="Phone"
          name="phone"
          type="tel"
          placeholder="Phone (optional)"
          value={values.phone}
          error={errors.phone}
          autoComplete="tel"
          onChange={handleChange}
        />
        <TextField
          label="Password"
          name="password"
          type="password"
          placeholder="Password"
          value={values.password}
          error={errors.password}
          autoComplete="new-password"
          onChange={handleChange}
        />
        <TextField
          label="Confirm Password"
          name="confirmPassword"
          type="password"
          placeholder="Confirm Password"
          value={values.confirmPassword}
          error={errors.confirmPassword}
          autoComplete="new-password"
          onChange={handleChange}
        />
        <p className="text-center text-sm text-[#4B5563]">
          Already have an account?{" "}
          <Link
            to="/login"
            className="font-medium text-[#4461F2] hover:underline"
          >
            Login
          </Link>
        </p>

        <button
          type="submit"
          disabled={registerMutation.isPending}
          className="mt-1 h-12 w-full rounded-full bg-[#4461F2] text-sm font-medium text-white shadow-[0_18px_30px_rgba(68,97,242,0.25)] transition hover:bg-[#3651d9] disabled:opacity-60"
        >
          {registerMutation.isPending
            ? "Creating Account..."
            : "Create Account"}
        </button>
      </form>
    </AuthLayout>
  );
}
