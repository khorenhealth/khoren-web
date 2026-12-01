"use client";

import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";

import { Button } from "@/components/ui/button";
import {
  ctaPrimaryClassName,
  ctaPrimaryStyle,
} from "@/components/_core/landing-pages/shared/cta-button-styles";
import { useResendEmail } from "@/features/auth/use-resend-email";
import { useVerifyEmail } from "@/features/auth/use-verify-email";
import type { ChangeUnverifiedEmailResult } from "@/features/auth/use-change-unverified-email";
import { isApiError } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { ChangeEmailDialog } from "./change-email-dialog";

const CODE_LENGTH = 6;
const RESEND_SECONDS = 5 * 60 + 32;

function formatTime(totalSeconds: number) {
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

function secondsUntil(timestamp: string) {
  const availableAt = Date.parse(timestamp);
  if (Number.isNaN(availableAt)) return RESEND_SECONDS;
  return Math.max(0, Math.ceil((availableAt - Date.now()) / 1000));
}

export function VerifyEmailForm({ email }: { email: string }) {
  const router = useRouter();
  const verifyEmail = useVerifyEmail();
  const resendEmail = useResendEmail();
  const [digits, setDigits] = useState<string[]>(() => Array(CODE_LENGTH).fill(""));
  const [secondsLeft, setSecondsLeft] = useState(RESEND_SECONDS);
  const [verifyError, setVerifyError] = useState<string | null>(null);
  const [resendError, setResendError] = useState<string | null>(null);
  const [activeEmail, setActiveEmail] = useState(email);
  const [changeEmailOpen, setChangeEmailOpen] = useState(false);
  const inputs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    setActiveEmail(email);
  }, [email]);

  function handleEmailChanged(result: ChangeUnverifiedEmailResult) {
    setActiveEmail(result.email);
    setDigits(Array(CODE_LENGTH).fill(""));
    setVerifyError(null);
    setResendError(null);
    setSecondsLeft(secondsUntil(result.resend_available_at));
    router.replace(`/auth/verify-email?${new URLSearchParams({ email: result.email })}`);
  }

  async function handleVerify(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setVerifyError(null);

    try {
      await verifyEmail.mutateAsync({ email: activeEmail, code: digits.join("") });
      router.push("/dashboard");
    } catch (error) {
      setVerifyError(
        isApiError(error)
          ? (error.errors.code?.[0] ?? error.message)
          : "Could not verify your email. Check your connection and try again.",
      );
    }
  }

  async function handleResend() {
    setResendError(null);

    try {
      const result = await resendEmail.mutateAsync({ email: activeEmail });
      setSecondsLeft(secondsUntil(result.resend_available_at));
    } catch (error) {
      setResendError(
        isApiError(error)
          ? error.message
          : "Could not resend the code. Check your connection and try again.",
      );
    }
  }

  useEffect(() => {
    const timer = window.setInterval(() => {
      setSecondsLeft((current) => (current > 0 ? current - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, []);

  function focusInput(index: number) {
    inputs.current[index]?.focus();
  }

  function updateDigit(index: number, rawValue: string) {
    const digit = rawValue.replace(/\D/g, "").slice(-1);
    setVerifyError(null);
    setDigits((current) => {
      const next = [...current];
      next[index] = digit;
      return next;
    });
    if (digit && index < CODE_LENGTH - 1) focusInput(index + 1);
  }

  function handleKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      focusInput(index - 1);
    }
    if (event.key === "ArrowLeft" && index > 0) focusInput(index - 1);
    if (event.key === "ArrowRight" && index < CODE_LENGTH - 1) {
      focusInput(index + 1);
    }
  }

  function handlePaste(event: ClipboardEvent<HTMLInputElement>) {
    const pasted = event.clipboardData.getData("text").replace(/\D/g, "").slice(0, CODE_LENGTH);
    if (!pasted) return;

    event.preventDefault();
    setVerifyError(null);
    setDigits(Array.from({ length: CODE_LENGTH }, (_, index) => pasted[index] ?? ""));
    focusInput(Math.min(pasted.length, CODE_LENGTH) - 1);
  }

  const code = digits.join("");

  return (
    <div className="max-h-[calc(100dvh-var(--auth-header-height))] min-h-0 w-full max-w-[440px] overflow-y-auto rounded-[1.75rem] bg-white px-6 py-8 shadow-[0_16px_50px_rgba(11,105,201,0.08)] sm:px-8 sm:py-10">
      <h1 className="text-3xl font-bold tracking-tight text-healiu-dark-dark">
        Email Verification
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-healiu-dark">
        Check your email, we sent a code to {activeEmail}
      </p>
      <p className="mt-1 text-sm text-healiu-dark">
        If this is not your mail,{" "}
        <button
          type="button"
          onClick={() => setChangeEmailOpen(true)}
          className="font-medium text-healiu-blue hover:underline"
        >
          Change email
        </button>
      </p>

      <form className="mt-7" onSubmit={handleVerify}>
        <div className="flex justify-between gap-2">
          {digits.map((digit, index) => (
            <input
              key={index}
              ref={(node) => {
                inputs.current[index] = node;
              }}
              value={digit}
              inputMode="numeric"
              autoComplete={index === 0 ? "one-time-code" : "off"}
              aria-label={`Digit ${index + 1}`}
              maxLength={1}
              onChange={(event) => updateDigit(index, event.target.value)}
              onKeyDown={(event) => handleKeyDown(index, event)}
              onPaste={handlePaste}
              aria-invalid={Boolean(verifyError) || undefined}
              className={cn(
                "h-12 w-12 rounded-xl border bg-white text-center text-base font-medium text-healiu-dark-dark outline-none transition-colors sm:h-14 sm:w-14",
                verifyError
                  ? "border-red-400 focus:border-red-500"
                  : "border-[#E6E8EC] focus:border-healiu-blue",
              )}
            />
          ))}
        </div>

        {verifyError ? (
          <p className="mt-3 text-sm text-red-500" role="alert">
            {verifyError}
          </p>
        ) : null}

        <Button
          type="submit"
          disabled={verifyEmail.isPending || code.length < CODE_LENGTH}
          className={cn(ctaPrimaryClassName, "mt-6 h-12 w-full rounded-xl")}
          style={ctaPrimaryStyle}
        >
          {verifyEmail.isPending ? "Verifying..." : "Verify"}
        </Button>
      </form>

      <p className="mt-4 text-sm text-healiu-dark">
        Didn&apos;t get a code?{" "}
        {secondsLeft > 0 ? (
          <span className="font-medium text-healiu-blue">{formatTime(secondsLeft)}</span>
        ) : (
          <button
            type="button"
            onClick={handleResend}
            disabled={resendEmail.isPending}
            className="font-medium text-healiu-blue hover:underline disabled:opacity-60"
          >
            {resendEmail.isPending ? "Sending..." : "Resend code"}
          </button>
        )}
      </p>
      {resendError ? (
        <p className="mt-2 text-sm text-red-500" role="alert">
          {resendError}
        </p>
      ) : null}

      <ChangeEmailDialog
        open={changeEmailOpen}
        email={activeEmail}
        onOpenChange={setChangeEmailOpen}
        onChanged={handleEmailChanged}
      />
    </div>
  );
}
