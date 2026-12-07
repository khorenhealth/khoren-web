"use client";

import { useQuery } from "@tanstack/react-query";

const statesUrl = "https://facts.ng/api/states";

export type NigeriaState = {
  id: string;
  name: string;
  capital: string;
  administrativeDivisionLabel: string;
};

export type NigeriaStateDetail = NigeriaState & {
  lgas: string[];
};

async function readJson<T>(response: Response, fallback: string): Promise<T> {
  if (!response.ok) throw new Error(fallback);
  return response.json() as Promise<T>;
}

export function useNigeriaStates() {
  return useQuery({
    queryKey: ["nigeria-states"],
    queryFn: async () =>
      readJson<NigeriaState[]>(await fetch(statesUrl), "Could not load Nigerian states."),
    staleTime: 24 * 60 * 60 * 1000,
  });
}

export function useNigeriaState(stateId: string) {
  return useQuery({
    queryKey: ["nigeria-state", stateId],
    queryFn: async () =>
      readJson<NigeriaStateDetail>(
        await fetch(`${statesUrl}/${stateId}`),
        "Could not load this state's local government areas.",
      ),
    enabled: Boolean(stateId),
    staleTime: 24 * 60 * 60 * 1000,
  });
}
