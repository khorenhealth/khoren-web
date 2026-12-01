"use client";

import { useMutation } from "@tanstack/react-query";

import { api } from "@/lib/api/client";

export type ResendEmailInput = {
  email: string;
};

export type ResendEmailResult = {
  email: string;
  expires_at: string;
  resend_available_at: string;
};

export function resendEmail(input: ResendEmailInput) {
  return api<ResendEmailResult>("/api/email/resend", {
    method: "POST",
    token: null,
    body: {
      email: input.email,
    },
  });
}

export function useResendEmail() {
  return useMutation({
    mutationFn: resendEmail,
  });
}
