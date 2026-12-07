"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api/client";
import { profileQueryKey } from "./use-profile";

export type SavePrivacyInput = {
  care_consent: boolean;
  anonymised_data_sharing: boolean;
};

export function savePrivacy(input: SavePrivacyInput) {
  return api<string>("/api/profile/privacy", {
    method: "POST",
    body: input,
  });
}

export function useSavePrivacy() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: savePrivacy,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: profileQueryKey });
    },
  });
}
