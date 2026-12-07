"use client";

import { useEffect, useState } from "react";

import { profileHasSavedDetails, useProfile } from "@/features/profile/use-profile";
import { useAuthStore } from "@/stores/auth";
import { ContactInfo } from "./contact-info";
import { HealthInfo } from "./health-info";
import { Location } from "./location";
import { MedicationsInfo } from "./medications-info";
import { Notification } from "./notification";
import { PersonalInfo } from "./personal-info";
import { PrivacyAndConsent } from "./privacy-and-consent";
import { Review } from "./review";
import { Welcome } from "./welcome";

type ProfileStep =
  | "welcome"
  | "personal-info"
  | "location"
  | "health-info"
  | "medications-info"
  | "contact-info"
  | "notification"
  | "privacy"
  | "review";

export function Profile() {
  const token = useAuthStore((state) => state.token);
  const profile = useProfile();
  const [sessionReady, setSessionReady] = useState(false);
  const [step, setStep] = useState<ProfileStep>("welcome");
  const savedProfile = profile.data ? profileHasSavedDetails(profile.data.data) : false;

  useEffect(() => {
    let active = true;
    const persistApi = useAuthStore.persist;

    if (!persistApi) {
      setSessionReady(true);
      return;
    }

    void persistApi.rehydrate().finally(() => {
      if (active) setSessionReady(true);
    });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (savedProfile && step === "welcome") {
      setStep("personal-info");
    }
  }, [savedProfile, step]);

  if (step === "review") {
    return (
      <Review
        onBack={() => setStep("privacy")}
        onEdit={(target) => setStep(target)}
      />
    );
  }

  if (step === "privacy") {
    return (
      <PrivacyAndConsent
        onBack={() => setStep("notification")}
        onContinue={() => setStep("review")}
      />
    );
  }

  if (step === "notification") {
    return (
      <Notification
        onBack={() => setStep("contact-info")}
        onContinue={() => setStep("privacy")}
      />
    );
  }

  if (step === "contact-info") {
    return (
      <ContactInfo
        onBack={() => setStep("medications-info")}
        onContinue={() => setStep("notification")}
      />
    );
  }

  if (step === "medications-info") {
    return (
      <MedicationsInfo
        onBack={() => setStep("health-info")}
        onContinue={() => setStep("contact-info")}
      />
    );
  }

  if (step === "health-info") {
    return (
      <HealthInfo
        onBack={() => setStep("location")}
        onContinue={() => setStep("medications-info")}
      />
    );
  }

  if (step === "location") {
    return (
      <Location
        onBack={() => setStep("personal-info")}
        onContinue={() => setStep("health-info")}
      />
    );
  }

  if (step === "personal-info") {
    return (
      <PersonalInfo
        onBack={savedProfile ? undefined : () => setStep("welcome")}
        onContinue={() => setStep("location")}
      />
    );
  }

  const waitingForProfile = !sessionReady || (Boolean(token) && profile.isPending);
  if (waitingForProfile || savedProfile) return null;

  return <Welcome onStart={() => setStep("personal-info")} />;
}

export {
  ContactInfo,
  HealthInfo,
  Location,
  MedicationsInfo,
  Notification,
  PersonalInfo,
  PrivacyAndConsent,
  Review,
  Welcome,
};
