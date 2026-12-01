"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Dialog } from "@base-ui/react/dialog";

import { Button } from "@/components/ui/button";
import {
  ctaPrimaryClassName,
  ctaPrimaryStyle,
} from "@/components/_core/landing-pages/shared/cta-button-styles";
import {
  useChangeUnverifiedEmail,
  type ChangeUnverifiedEmailResult,
} from "@/features/auth/use-change-unverified-email";
import { isApiError, type FieldErrors } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { FloatingField } from "./floating-form-field";

const fields = ["email", "password", "new_email"] as const;

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return <p className="mt-1.5 text-xs text-red-500">{message}</p>;
}

export function ChangeEmailDialog({
  open,
  email,
  onOpenChange,
  onChanged,
}: {
  open: boolean;
  email: string;
  onOpenChange: (open: boolean) => void;
  onChanged: (result: ChangeUnverifiedEmailResult) => void;
}) {
  const changeEmail = useChangeUnverifiedEmail();
  const [currentEmail, setCurrentEmail] = useState(email);
  const [password, setPassword] = useState("");
  const [newEmail, setNewEmail] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});

  useEffect(() => {
    if (!open) return;
    setCurrentEmail(email);
    setPassword("");
    setNewEmail("");
    setFormError(null);
    setFieldErrors({});
  }, [open, email]);

  function clearField(field: string) {
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    try {
      const result = await changeEmail.mutateAsync({
        email: currentEmail.trim(),
        password,
        new_email: newEmail.trim(),
      });
      onChanged(result);
      onOpenChange(false);
    } catch (error) {
      if (!isApiError(error)) {
        setFormError("Could not change your email. Check your connection and try again.");
        return;
      }

      const known: FieldErrors = {};
      const other: string[] = [];

      for (const [field, messages] of Object.entries(error.errors)) {
        if (fields.includes(field as (typeof fields)[number])) known[field] = messages;
        else other.push(...messages);
      }

      setFieldErrors(known);
      setFormError(
        Object.keys(known).length === 0 ? (other[0] ?? error.message) : (other[0] ?? null),
      );
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-[80] bg-[#102844]/40 transition-opacity duration-150 data-ending-style:opacity-0 data-starting-style:opacity-0" />
        <Dialog.Popup className="fixed top-1/2 left-1/2 z-[80] w-[calc(100%-2rem)] max-w-[26rem] -translate-x-1/2 -translate-y-1/2 rounded-2xl bg-white px-6 py-6 shadow-[0_24px_60px_rgba(16,40,68,0.22)] transition duration-150 data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0">
          <Dialog.Title className="text-xl font-bold tracking-tight text-healiu-dark-dark">
            Change email
          </Dialog.Title>
          <Dialog.Description className="mt-1 text-sm text-healiu-dark">
            Update the address while it is still unverified. We will send a new code.
          </Dialog.Description>

          <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
            <div>
              <FloatingField
                id="change-email-current"
                label="Current email"
                type="email"
                placeholder="you@mail.com"
                autoComplete="email"
                value={currentEmail}
                invalid={Boolean(fieldErrors.email)}
                onChange={(value) => {
                  setCurrentEmail(value);
                  clearField("email");
                }}
              />
              <FieldError message={fieldErrors.email?.[0]} />
            </div>
            <div>
              <FloatingField
                id="change-email-password"
                label="Password"
                type="password"
                placeholder="Enter password"
                autoComplete="current-password"
                value={password}
                invalid={Boolean(fieldErrors.password)}
                onChange={(value) => {
                  setPassword(value);
                  clearField("password");
                }}
              />
              <FieldError message={fieldErrors.password?.[0]} />
            </div>
            <div>
              <FloatingField
                id="change-email-new"
                label="New email"
                type="email"
                placeholder="new@mail.com"
                autoComplete="email"
                value={newEmail}
                invalid={Boolean(fieldErrors.new_email)}
                onChange={(value) => {
                  setNewEmail(value);
                  clearField("new_email");
                }}
              />
              <FieldError message={fieldErrors.new_email?.[0]} />
            </div>

            {formError ? (
              <p className="text-sm text-red-500" role="alert">
                {formError}
              </p>
            ) : null}

            <div className="flex items-center justify-end gap-3 pt-1">
              <Dialog.Close
                type="button"
                className="inline-flex h-10 items-center justify-center rounded-full bg-[#E7EEF5] px-5 text-sm font-semibold text-healiu-dark-dark transition-colors hover:bg-[#DCE6F0]"
              >
                Cancel
              </Dialog.Close>
              <Button
                type="submit"
                disabled={changeEmail.isPending}
                className={cn(ctaPrimaryClassName, "h-10 rounded-full px-5")}
                style={ctaPrimaryStyle}
              >
                {changeEmail.isPending ? "Updating..." : "Update email"}
              </Button>
            </div>
          </form>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
