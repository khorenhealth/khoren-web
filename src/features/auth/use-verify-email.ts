"use client";

import { useMutation } from "@tanstack/react-query";

import { api } from "@/lib/api/client";
import { useAuthStore, type AuthUser } from "@/stores/auth";

export type VerifyEmailInput = {
  email: string;
  code: string;
};

export type VerifyEmailResult = {
  token: string;
  user: AuthUser;
};

export function verifyEmail(input: VerifyEmailInput) {
  return api<VerifyEmailResult>("/api/email/verify", {
    method: "POST",
    token: null,
    body: {
      email: input.email,
      code: input.code,
    },
  });
}

export function useVerifyEmail() {
  return useMutation({
    mutationFn: verifyEmail,
    onSuccess: (result) => {
      useAuthStore.getState().setSession(result);
    },
  });
}
