"use client";

import { useMutation } from "@tanstack/react-query";

import { api, isApiError } from "@/lib/api/client";
import { useAuthStore, type AuthUser } from "@/stores/auth";

export type SignInInput = {
  email: string;
  password: string;
};

export type SignInUser = AuthUser;

export type SignInResult = {
  token: string;
  user: SignInUser;
  completed_steps: number[];
};

export function signIn(input: SignInInput) {
  return api<SignInResult>("/api/sign-in", {
    method: "POST",
    token: null,
    body: {
      email: input.email,
      password: input.password,
    },
  });
}

export function unverifiedEmail(error: unknown) {
  if (!isApiError(error) || error.status !== 403) return null;
  if (!error.data || typeof error.data !== "object" || !("email" in error.data)) {
    return null;
  }

  return typeof error.data.email === "string" ? error.data.email : null;
}

export function useSignIn() {
  return useMutation({
    mutationFn: signIn,
    onSuccess: (result) => {
      useAuthStore.getState().setSession(result);
    },
  });
}
