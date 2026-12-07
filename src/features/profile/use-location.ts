"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api/client";
import { profileQueryKey } from "./use-profile";

export type SaveHomeVisitInput = {
  street_address: string;
  state: string;
  local_government_area: string;
  country: string;
  landmark?: string | null;
  access_directions?: string | null;
};

export function saveHomeVisit(input: SaveHomeVisitInput) {
  return api<string>("/api/profile/home-visit", {
    method: "POST",
    body: {
      street_address: input.street_address,
      state: input.state,
      local_government_area: input.local_government_area,
      country: input.country,
      landmark: input.landmark ?? null,
      access_directions: input.access_directions ?? null,
    },
  });
}

export function useSaveHomeVisit() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: saveHomeVisit,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: profileQueryKey });
    },
  });
}
