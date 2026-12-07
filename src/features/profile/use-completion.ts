"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api/client";
import { profileQueryKey } from "./use-profile";

export function completeProfile() {
  return api<string>("/api/profile/completion", {
    method: "POST",
    body: { accuracy_confirmed: "yes" },
  });
}

export function useCompleteProfile() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: completeProfile,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: profileQueryKey });
    },
  });
}
