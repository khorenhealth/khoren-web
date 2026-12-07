"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import { api } from "@/lib/api/client";
import { profileQueryKey } from "./use-profile";

export type SaveNotificationsInput = {
  visit_reminders: boolean;
  medication_reminders: boolean;
  visit_reports_ready: boolean;
  clinical_alerts: boolean;
  channels: {
    email: boolean;
    sms: boolean;
    in_app: boolean;
  };
  promotions: boolean;
};

export function saveNotifications(input: SaveNotificationsInput) {
  return api<string>("/api/profile/notifications", {
    method: "POST",
    body: input,
  });
}

export function useSaveNotifications() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: saveNotifications,
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: profileQueryKey });
    },
  });
}
