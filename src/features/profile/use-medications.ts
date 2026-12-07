"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api/client";
import { profileQueryKey } from "./use-profile";

export type MedicationInput = {
  name: string;
  strength?: string | null;
  frequency?: string | null;
};

export type SaveMedicationsInput = {
  medications: MedicationInput[];
};

export function saveMedications(input: SaveMedicationsInput) {
  return api<string>("/api/profile/medications", {
    method: "POST",
    body: {
      medications: input.medications.map((medication) => ({
        name: medication.name,
        strength: medication.strength ?? null,
        frequency: medication.frequency ?? null,
      })),
    },
  });
}

export function useSaveMedications() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: saveMedications,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: profileQueryKey });
    },
  });
}
