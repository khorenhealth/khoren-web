"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Check, Eye, EyeOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  ctaPrimaryClassName,
  ctaPrimaryStyle,
} from "@/components/_core/landing-pages/shared/cta-button-styles";
import { useSignUp } from "@/features/auth/use-sign-up";
import { isApiError, type FieldErrors } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { FloatingField } from "./floating-form-field";
import { GoogleSignButton } from "./Google-sign-button";

const knownErrorFields = [
  "name",
  "email",
  "password",
  "password_confirmation",
  "terms",
] as const;

const passwordRules = [
  {
    label: "At least 1 uppercase",
    test: (password: string) => /[A-Z]/.test(password),
  },
  {
    label: "At least 1 number",
    test: (password: string) => /\d/.test(password),
  },
  {
    label: "At least 1 special character",
    test: (password: string) => /[^A-Za-z0-9]/.test(password),
  },
  {
    label: "At least 8 character",
    test: (password: string) => password.length >= 8,
  },
];

function PasswordChecks({ password }: { password: string }) {
  return (
    <div className="space-y-2">
      <p className="text-xs text-healiu-dark">Must contain at least:</p>
      <ul className="grid grid-cols-2 gap-x-3 gap-y-1.5">
        {passwordRules.map((rule) => {
          const met = rule.test(password);

          return (
            <li
              key={rule.label}
              className={cn(
                "flex items-center gap-1.5 text-xs",
                met ? "text-healiu-green-dark" : "text-healiu-dark-lighter",
              )}
            >
              <span
                className={cn(
                  "flex size-3.5 shrink-0 items-center justify-center rounded-full",
                  met
                    ? "bg-healiu-green text-white"
                    : "border border-healiu-dark-lighter",
                )}
              >
                {met ? <Check className="size-2.5" strokeWidth={3} /> : null}
              </span>
              {rule.label}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1.5 text-xs text-red-500">{message}</p>;
}

export function SignupForm() {
  const router = useRouter();
  const signUp = useSignUp();
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});
  const passwordIsValid = passwordRules.every((rule) => rule.test(password));
  const passwordsMismatch =
    confirmPassword.length > 0 && confirmPassword !== password;

  function clearServerError(field: string) {
    setServerErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setServerErrors({});

    const formData = new FormData(event.currentTarget);
    const email = String(formData.get("email") ?? "").trim();
    const name = String(formData.get("name") ?? "").trim();

    try {
      const result = await signUp.mutateAsync({
        email,
        name: name || null,
        password,
        password_confirmation: confirmPassword,
        terms: "yes",
      });
      const params = new URLSearchParams({ email: result.email });
      router.push(`/auth/verify-email?${params.toString()}`);
    } catch (error) {
      if (!isApiError(error)) {
        setFormError(
          "Could not create your account. Check your connection and try again.",
        );
        return;
      }

      const knownErrors: FieldErrors = {};
      const otherMessages: string[] = [];

      for (const [field, messages] of Object.entries(error.errors)) {
        if (knownErrorFields.includes(field as (typeof knownErrorFields)[number])) {
          knownErrors[field] = messages;
        } else {
          otherMessages.push(...messages);
        }
      }

      setServerErrors(knownErrors);
      setFormError(
        Object.keys(knownErrors).length === 0
          ? (otherMessages[0] ?? error.message)
          : (otherMessages[0] ?? null),
      );
    }
  }

  return (
    <div className="max-h-[calc(100dvh-var(--auth-header-height))] min-h-0 w-full overflow-y-auto rounded-t-[1.75rem] bg-white p-6 shadow-[0_12px_40px_rgba(11,105,201,0.1)] sm:p-8">
      <h1 className="text-3xl font-bold tracking-tight text-healiu-dark-dark">
        Sign up
      </h1>
      <p className="mt-2 text-sm text-healiu-dark mb-6">
        Sign up to enjoy the features of Khoren
      </p>

      {/* <GoogleSignButton className="mt-6" />

      <div className="relative my-6">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-border" />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="bg-white px-3 text-healiu-dark">or</span>
        </div>
      </div> */}

      <form className="space-y-5" onSubmit={handleSubmit}>
        <div>
          <FloatingField
            id="name"
            label="Your Name"
            placeholder="John Markton"
            autoComplete="name"
            invalid={Boolean(serverErrors.name)}
            onChange={() => clearServerError("name")}
          />
          <FieldError message={serverErrors.name?.[0]} />
        </div>
        <div>
          <FloatingField
            id="email"
            label="Email"
            type="email"
            placeholder="Youremail@mail.com"
            autoComplete="email"
            invalid={Boolean(serverErrors.email)}
            onChange={() => clearServerError("email")}
          />
          <FieldError message={serverErrors.email?.[0]} />
        </div>
        <div className="space-y-3">
          <FloatingField
            id="password"
            label="Create Password"
            type={showPassword ? "text" : "password"}
            placeholder="••••••••••••"
            autoComplete="new-password"
            value={password}
            invalid={Boolean(serverErrors.password)}
            onChange={(value) => {
              setPassword(value);
              clearServerError("password");
            }}
            trailing={
              <button
                type="button"
                aria-label={showPassword ? "Hide password" : "Show password"}
                onClick={() => setShowPassword((value) => !value)}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-healiu-dark hover:text-healiu-dark-dark"
              >
                {showPassword ? (
                  <EyeOff className="size-4" />
                ) : (
                  <Eye className="size-4" />
                )}
              </button>
            }
          />
          <FieldError message={serverErrors.password?.[0]} />
          <PasswordChecks password={password} />
        </div>

        <div>
          <FloatingField
            id="confirm-password"
            label="Confirm Password"
            type="password"
            placeholder="••••••••••••"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(value) => {
              setConfirmPassword(value);
              clearServerError("password_confirmation");
            }}
            invalid={passwordsMismatch || Boolean(serverErrors.password_confirmation)}
          />
          {passwordsMismatch ? (
            <p className="mt-1.5 text-xs text-red-500">
              Password doesn&apos;t match
            </p>
          ) : (
            <FieldError message={serverErrors.password_confirmation?.[0]} />
          )}
        </div>

        <div>
          <label className="flex items-center gap-2.5 text-sm text-healiu-dark">
            <input
              type="checkbox"
              checked={agreed}
              onChange={(event) => {
                setAgreed(event.target.checked);
                clearServerError("terms");
              }}
              className="size-4 rounded border-border accent-healiu-blue"
            />
            I Agree the terms and conditions
          </label>
          <FieldError message={serverErrors.terms?.[0]} />
        </div>

        {formError ? (
          <p className="text-sm text-red-500" role="alert">
            {formError}
          </p>
        ) : null}

        <Button
          type="submit"
          className={cn(ctaPrimaryClassName, "h-11 w-full rounded-xl")}
          style={ctaPrimaryStyle}
          disabled={
            signUp.isPending ||
            !agreed ||
            !passwordIsValid ||
            passwordsMismatch ||
            confirmPassword.length === 0
          }
        >
          {signUp.isPending ? "Signing up..." : "Sign up"}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-healiu-dark">
        Already have an account?{" "}
        <Link
          href="/auth/sign-in"
          className="font-semibold text-healiu-dark-dark hover:text-healiu-blue"
        >
          Sign in
        </Link>
      </p>
    </div>
  );
}
