"use client";

import { useQuery } from "@tanstack/react-query";

import { api } from "@/lib/api/client";
import { useAuthStore } from "@/stores/auth";

export const profileQueryKey = ["profile"] as const;

export type ProfileHomeVisit = {
  street_address: string | null;
  state: string | null;
  local_government_area: string | null;
  country: string | null;
  landmark: string | null;
  access_directions: string | null;
};

export type ProfileMedicalInformation = {
  primary_condition: string | null;
  blood_group: string | null;
  allergy_status: string | null;
  known_allergies: string | null;
  other_conditions: string | null;
};

export type ProfileEmergencyContact = {
  full_name: string | null;
  relationship: string | null;
  phone: string | null;
  permission_to_contact: boolean;
};

export type ProfileNotificationChannels = {
  email: boolean;
  sms: boolean;
  in_app: boolean;
};

export type ProfileNotifications = {
  visit_reminders: boolean;
  medication_reminders: boolean;
  visit_reports_ready: boolean;
  clinical_alerts: boolean;
  channels: ProfileNotificationChannels;
  promotions: boolean;
};

export type ProfilePrivacy = {
  care_consent: boolean;
  care_consent_given_at: string | null;
  anonymised_data_sharing: boolean;
};

export type ProfileCompletion = {
  accuracy_confirmed: boolean;
  accuracy_confirmed_at: string | null;
  setup_completed_at: string | null;
};

export type Profile = {
  first_name: string | null;
  last_name: string | null;
  email: string;
  email_verified_at: string | null;
  date_of_birth: string | null;
  gender: string | null;
  phone: string | null;
  photo_url: string | null;
  home_visit: ProfileHomeVisit;
  medical_information: ProfileMedicalInformation;
  medications: unknown[];
  supporting_records: unknown[];
  emergency_contact: ProfileEmergencyContact;
  notifications: ProfileNotifications;
  privacy: ProfilePrivacy;
  completion: ProfileCompletion;
  completed_steps: number[];
};

export type ProfileResponse = {
  data: Profile;
};

function hasText(value: string | null | undefined) {
  return Boolean(value?.trim());
}

export function profileHasSavedDetails(profile: Profile) {
  if (hasText(profile.photo_url)) return true;
  if (
    hasText(profile.first_name) ||
    hasText(profile.last_name) ||
    hasText(profile.date_of_birth) ||
    hasText(profile.gender) ||
    hasText(profile.phone)
  ) {
    return true;
  }

  if (Object.values(profile.home_visit).some(hasText)) return true;
  if (Object.values(profile.medical_information).some(hasText)) return true;
  if (profile.medications.length > 0 || profile.supporting_records.length > 0) return true;

  const contact = profile.emergency_contact;
  if (
    hasText(contact.full_name) ||
    hasText(contact.relationship) ||
    hasText(contact.phone) ||
    contact.permission_to_contact
  ) {
    return true;
  }

  if (
    profile.privacy.care_consent ||
    profile.privacy.anonymised_data_sharing ||
    hasText(profile.privacy.care_consent_given_at)
  ) {
    return true;
  }

  if (
    profile.completion.accuracy_confirmed ||
    hasText(profile.completion.accuracy_confirmed_at) ||
    hasText(profile.completion.setup_completed_at)
  ) {
    return true;
  }

  return profile.completed_steps.length > 0;
}

export function getProfile() {
  return api<ProfileResponse>("/api/profile");
}

export function useProfile() {
  const token = useAuthStore((state) => state.token);

  return useQuery({
    queryKey: profileQueryKey,
    queryFn: getProfile,
    enabled: Boolean(token),
  });
}
