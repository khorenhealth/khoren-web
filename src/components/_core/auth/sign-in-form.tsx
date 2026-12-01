"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  ctaPrimaryClassName,
  ctaPrimaryStyle,
} from "@/components/_core/landing-pages/shared/cta-button-styles";
import { unverifiedEmail, useSignIn } from "@/features/auth/use-sign-in";
import { isApiError, type FieldErrors } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { FloatingField } from "./floating-form-field";

const knownErrorFields = ["email", "password"] as const;

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1.5 text-xs text-red-500">{message}</p>;
}

export function SignInForm() {
  const router = useRouter();
  const signIn = useSignIn();
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [serverErrors, setServerErrors] = useState<FieldErrors>({});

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
    const password = String(formData.get("password") ?? "");

    try {
      const result = await signIn.mutateAsync({ email, password });
      router.push(result.completed_steps.length === 0 ? "/profile" : "/dashboard");
    } catch (error) {
      const pendingEmail = unverifiedEmail(error);
      if (pendingEmail) {
        const params = new URLSearchParams({ email: pendingEmail });
        router.push(`/auth/verify-email?${params.toString()}`);
        return;
      }

      if (!isApiError(error)) {
        setFormError("Could not sign you in. Check your connection and try again.");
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
    <div className="max-h-[calc(100dvh-var(--auth-header-height))] min-h-0 w-full overflow-y-auto rounded-t-[1.75rem] bg-white px-6 py-8 shadow-[0_16px_50px_rgba(11,105,201,0.08)] sm:px-8 sm:py-10">
      <h1 className="text-3xl font-bold tracking-tight text-healiu-dark-dark">
        Sign In
      </h1>
      <p className="mt-2 text-sm text-healiu-dark mb-7">
        Sign In to enjoy the feature of Khoren
      </p>

      {/* <GoogleSignButton className="mt-7" />

      <div className="relative my-6">
        <div className="absolute inset-0 flex items-center">
          <span className="w-full border-t border-[#E6E8EC]" />
        </div>
        <div className="relative flex justify-center text-xs">
          <span className="bg-white px-3 text-healiu-dark-lighter">or</span>
        </div>
      </div> */}

      <form className="space-y-5" onSubmit={handleSubmit}>
        <div>
          <FloatingField
            id="email"
            label="Email"
            type="email"
            placeholder="Enter email"
            autoComplete="email"
            invalid={Boolean(serverErrors.email)}
            onChange={() => clearServerError("email")}
          />
          <FieldError message={serverErrors.email?.[0]} />
        </div>
        <div>
          <FloatingField
            id="password"
            label="Password"
            type={showPassword ? "text" : "password"}
            placeholder="Enter password"
            autoComplete="current-password"
            invalid={Boolean(serverErrors.password)}
            onChange={() => clearServerError("password")}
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
        </div>

        <div className="pt-1">
          <button
            type="button"
            className="text-sm font-medium text-healiu-blue hover:underline"
          >
            Forgot Password?
          </button>
        </div>

        {formError ? (
          <p className="text-sm text-red-500" role="alert">
            {formError}
          </p>
        ) : null}

        <Button
          type="submit"
          className={cn(ctaPrimaryClassName, "h-12 w-full rounded-xl")}
          style={ctaPrimaryStyle}
          disabled={signIn.isPending}
        >
          {signIn.isPending ? "Signing in..." : "Sign In"}
        </Button>
      </form>

      <p className="mt-6 text-center text-sm text-healiu-dark">
        Don&apos;t have an account yet?{" "}
        <Link
          href="/auth/sign-up"
          className="font-semibold text-healiu-dark-dark hover:text-healiu-blue"
        >
          Sign Up
        </Link>
      </p>
    </div>
  );
}
