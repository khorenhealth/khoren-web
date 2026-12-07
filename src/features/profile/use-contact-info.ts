"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api/client";
import { profileQueryKey } from "./use-profile";

export type SaveEmergencyContactInput = {
  full_name?: string | null;
  relationship?: string | null;
  phone?: string | null;
  permission_to_contact: boolean;
};

export function saveEmergencyContact(input: SaveEmergencyContactInput) {
  return api<string>("/api/profile/emergency-contact", {
    method: "POST",
    body: {
      full_name: input.full_name ?? null,
      relationship: input.relationship ?? null,
      phone: input.phone ?? null,
      permission_to_contact: input.permission_to_contact,
    },
  });
}

export function useSaveEmergencyContact() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: saveEmergencyContact,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: profileQueryKey });
    },
  });
}
