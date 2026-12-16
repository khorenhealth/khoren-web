"use client";

import { useMutation } from "@tanstack/react-query";

import { api } from "@/lib/api/client";

export type SignUpTerms = "yes" | "on" | "1" | "true" | 1 | true;

export type SignUpInput = {
  email: string;
  password: string;
  password_confirmation: string;
  name?: string | null;
  terms: SignUpTerms;
};

export type SignUpResult = {
  email: string;
  expires_at: string;
  resend_available_at: string;
};

export function signUp(input: SignUpInput) {
  return api<SignUpResult>("/api/sign-up", {
    method: "POST",
    token: null,
    body: {
      email: input.email,
      password: input.password,
      password_confirmation: input.password_confirmation,
      ...(input.name ? { name: input.name } : {}),
      terms: input.terms,
    },
  });
}

export function useSignUp() {
  return useMutation({
    mutationFn: signUp,
  });
}
