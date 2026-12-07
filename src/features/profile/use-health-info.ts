"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api/client";
import { profileQueryKey } from "./use-profile";

export type SaveMedicalInformationInput = {
  primary_condition: string;
  blood_group: string;
  allergy_status: string;
  known_allergies?: string | null;
  other_conditions?: string | null;
};

export function saveMedicalInformation(input: SaveMedicalInformationInput) {
  return api<string>("/api/profile/medical-information", {
    method: "POST",
    body: {
      primary_condition: input.primary_condition,
      blood_group: input.blood_group,
      allergy_status: input.allergy_status,
      known_allergies: input.known_allergies ?? null,
      other_conditions: input.other_conditions ?? null,
    },
  });
}

export function useSaveMedicalInformation() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: saveMedicalInformation,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: profileQueryKey });
    },
  });
}
