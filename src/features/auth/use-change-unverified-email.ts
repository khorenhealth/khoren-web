"use client";

import { useMutation } from "@tanstack/react-query";

import { api } from "@/lib/api/client";

export type ChangeUnverifiedEmailInput = {
  email: string;
  password: string;
  new_email: string;
};

export type ChangeUnverifiedEmailResult = {
  email: string;
  expires_at: string;
  resend_available_at: string;
};

export function changeUnverifiedEmail(input: ChangeUnverifiedEmailInput) {
  return api<ChangeUnverifiedEmailResult>("/api/email/change", {
    method: "POST",
    token: null,
    body: {
      email: input.email,
      password: input.password,
      new_email: input.new_email,
    },
  });
}

export function useChangeUnverifiedEmail() {
  return useMutation({
    mutationFn: changeUnverifiedEmail,
  });
}
