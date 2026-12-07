"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api/client";
import { profileQueryKey } from "./use-profile";

export const personalInfoQueryKey = profileQueryKey;

export const personalInfoGenders = [
  "female",
  "male",
  "non_binary",
  "self_describe",
  "prefer_not_to_say",
] as const;

export type PersonalInfoGender = (typeof personalInfoGenders)[number];

export type SavePersonalInfoInput = {
  first_name: string;
  last_name: string;
  date_of_birth: string;
  gender: PersonalInfoGender | string;
  phone: string;
  email?: string;
};

function personalInfoBody(input: SavePersonalInfoInput) {
  return {
    first_name: input.first_name,
    last_name: input.last_name,
    date_of_birth: input.date_of_birth,
    gender: input.gender,
    phone: input.phone,
    ...(input.email ? { email: input.email } : {}),
  };
}

export function createPersonalInfo(input: SavePersonalInfoInput) {
  return api<string>("/api/profile", {
    method: "POST",
    body: personalInfoBody(input),
  });
}

export function updatePersonalInfo(input: SavePersonalInfoInput) {
  return api<string>("/api/profile", {
    method: "PUT",
    body: personalInfoBody(input),
  });
}

export function useCreatePersonalInfo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: createPersonalInfo,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: personalInfoQueryKey });
    },
  });
}

export function useUpdatePersonalInfo() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: updatePersonalInfo,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: personalInfoQueryKey });
    },
  });
}
