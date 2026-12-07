"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api/client";
import { profileQueryKey } from "./use-profile";

export function uploadProfilePhoto(photo: File) {
  const body = new FormData();
  body.append("photo", photo);

  return api<string>("/api/profile/photo", {
    method: "POST",
    body,
  });
}

export function useUploadProfilePhoto() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: uploadProfilePhoto,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: profileQueryKey });
    },
  });
}
