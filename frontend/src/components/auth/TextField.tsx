import { useState, type ChangeEvent } from "react";

interface TextFieldProps {
  label: string;
  name: string;
  placeholder?: string;
  type?: "text" | "email" | "password" | "tel";
  value: string;
  error?: string | undefined;
  autoComplete?: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
}

export default function TextField({
  label,
  name,
  placeholder,
  type = "text",
  value,
  error,
  autoComplete,
  onChange,
}: TextFieldProps) {
  const [showPassword, setShowPassword] = useState(false);
  const isPassword = type === "password";
  const resolvedType = isPassword ? (showPassword ? "text" : "password") : type;

  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={name} className="text-sm font-medium text-[#374151]">
        {label}
      </label>
      <div className="relative flex items-center">
        <input
          id={name}
          name={name}
          type={resolvedType}
          placeholder={placeholder}
          value={value}
          autoComplete={autoComplete}
          onChange={onChange}
          aria-invalid={error ? true : undefined}
          className={`h-11 w-full rounded-lg border bg-white pl-3.5 text-sm text-[#111827] placeholder:text-[#9CA3AF] outline-none transition focus:ring-2 ${
            isPassword ? "pr-11" : "pr-3.5"
          } ${
            error
              ? "border-[#F04438] focus:ring-[#F04438]/20"
              : "border-[#E2E8F0] focus:border-[#4461F2] focus:ring-[#4461F2]/20"
          }`}
        />

        {isPassword ? (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            className="absolute right-3 top-1/2 flex -translate-y-1/2 cursor-pointer items-center justify-center rounded-lg border-none bg-transparent p-1 text-[#94A3B8] transition-colors hover:text-[#374151]"
          >
            {showPassword ? (
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
                <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
                <path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
                <line x1="2" y1="2" x2="22" y2="22" />
              </svg>
            ) : (
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
                <circle cx="12" cy="12" r="3" />
              </svg>
            )}
          </button>
        ) : null}
      </div>
      {error ? <p className="text-xs text-[#F04438]">{error}</p> : null}
    </div>
  );
}
