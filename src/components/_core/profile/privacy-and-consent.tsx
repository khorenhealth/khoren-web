"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ChevronRight, Info } from "lucide-react";

import { FieldError } from "@/components/_core/field-error";
import { useSavePrivacy } from "@/features/profile/use-privacy";
import { useProfile } from "@/features/profile/use-profile";
import { isApiError, type FieldErrors } from "@/lib/api/client";

import {
  ProfileFormActions,
  profileSectionClassName,
  type ProfilePresentation,
} from "./presentation";
import { cn } from "@/lib/utils";

const totalSteps = 8;
const currentStep = 7;

function PreferenceSwitch({
  checked,
  label,
  onChange,
}: {
  checked: boolean;
  label: string;
  onChange: (checked: boolean) => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={`${label}, ${checked ? "on" : "off"}`}
      onClick={() => onChange(!checked)}
      className="flex shrink-0 flex-col items-center gap-1"
    >
      <span
        className={cn(
          "relative h-7 w-12 rounded-md border transition-colors",
          checked ? "border-healiu-blue bg-healiu-blue" : "border-[#D5DCE6] bg-[#EEF1F6]",
        )}
      >
        <span
          className={cn(
            "absolute top-0.5 left-0.5 size-6 rounded-sm bg-white shadow-sm transition-transform",
            checked && "translate-x-5",
          )}
        />
      </span>
      <span className="text-[11px] text-healiu-dark">{checked ? "On" : "Off"}</span>
    </button>
  );
}

const privacyErrorFields = ["care_consent", "anonymised_data_sharing"] as const;

export function PrivacyAndConsent({
  onBack,
  onContinue,
  presentation = "setup",
}: {
  onBack?: () => void;
  onContinue?: () => void;
  presentation?: ProfilePresentation;
}) {
  const [careConsent, setCareConsent] = useState(true);
  const [shareAnonymised, setShareAnonymised] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const appliedProfile = useRef(false);
  const profileQuery = useProfile();
  const savePrivacy = useSavePrivacy();
  const profile = profileQuery.data?.data;
  const privacy = profile?.privacy;
  const saving = savePrivacy.isPending;

  useEffect(() => {
    if (appliedProfile.current || !privacy) return;
    const hasSaved = Boolean(
      privacy.care_consent ||
        privacy.anonymised_data_sharing ||
        privacy.care_consent_given_at ||
        profile?.completed_steps.includes(7),
    );
    if (!hasSaved) return;
    appliedProfile.current = true;
    setCareConsent(privacy.care_consent);
    setShareAnonymised(privacy.anonymised_data_sharing);
  }, [privacy, profile?.completed_steps]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    if (!careConsent) return;

    const unchanged =
      Boolean(profile?.completed_steps.includes(7)) &&
      careConsent === Boolean(privacy?.care_consent) &&
      shareAnonymised === Boolean(privacy?.anonymised_data_sharing);

    if (unchanged) {
      onContinue?.();
      return;
    }

    try {
      await savePrivacy.mutateAsync({
        care_consent: careConsent,
        anonymised_data_sharing: shareAnonymised,
      });
      onContinue?.();
    } catch (error) {
      if (!isApiError(error)) {
        setFormError("Could not save your privacy choices. Check your connection and try again.");
        return;
      }

      const known: FieldErrors = {};
      const other: string[] = [];
      for (const [field, messages] of Object.entries(error.errors)) {
        if (privacyErrorFields.includes(field as (typeof privacyErrorFields)[number])) {
          known[field] = messages;
        } else {
          other.push(...messages);
        }
      }
      setFieldErrors(known);
      setFormError(Object.keys(known).length === 0 ? (other[0] ?? error.message) : (other[0] ?? null));
    }
  }

  return (
    <section className={profileSectionClassName(presentation)}>
      {presentation === "setup" ? (
      <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold text-healiu-blue sm:text-sm">
          Step {currentStep} of {totalSteps} · Privacy & consent
        </p>
        <p className="shrink-0 text-xs text-healiu-dark">
          {currentStep - 1} of {totalSteps} steps done
        </p>
      </div>
      <div className="mt-2 flex gap-1.5" aria-hidden="true">
        {Array.from({ length: totalSteps }, (_, index) => (
          <span
            key={index}
            className={cn(
              "h-1 flex-1 rounded-full",
              index < currentStep ? "bg-healiu-blue" : "bg-[#E4E7EC]",
            )}
          />
        ))}
      </div>
      </>
      ) : null}

      <h1 className={cn("text-2xl font-bold tracking-tight text-healiu-dark-dark sm:text-[1.75rem]", presentation === "setup" && "mt-5")}>
        Your information, your choice
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-healiu-dark">
        Understand how your details are used before you finish your profile.
      </p>

      <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
        <div className="flex gap-3 rounded-xl bg-healiu-blue-light px-4 py-3">
          <Info className="mt-0.5 size-4 shrink-0 text-healiu-blue" strokeWidth={2.25} />
          <div>
            <p className="text-sm font-semibold text-healiu-dark-dark">
              Used to support your care
            </p>
            <p className="mt-0.5 text-sm leading-relaxed text-healiu-dark">
              Khoren uses your profile to coordinate care. Health information is shared
              only with your assigned care team, including a clinical supervisor when needed
              for your care, and is never sold to third parties. No provider is assigned by
              completing setup.
            </p>
          </div>
        </div>

        <div className="space-y-3 rounded-xl border border-[#E6E8EC] px-4 py-4">
          <p className="text-sm font-semibold text-healiu-dark-dark">
            Care-related use · Required
          </p>
          <label className="flex items-start gap-2.5 text-sm leading-relaxed text-healiu-dark-dark">
            <input
              type="checkbox"
              checked={careConsent}
              onChange={(event) => {
                setCareConsent(event.target.checked);
                setFieldErrors((current) => {
                  if (!current.care_consent) return current;
                  const next = { ...current };
                  delete next.care_consent;
                  return next;
                });
              }}
              required
              className="mt-0.5 size-4 shrink-0 rounded border-border accent-healiu-blue"
            />
            <span>
              I consent to Khoren using my personal and health information to coordinate my
              care and sharing it with my assigned care team as described in the Privacy
              Policy. *
            </span>
          </label>
          <FieldError message={fieldErrors.care_consent?.[0]} />
          <p className="text-xs leading-relaxed text-healiu-dark">
            This consent is needed to complete your patient profile. If you&apos;re not ready,
            use Save & exit. You can manage consent in Settings or contact support.
          </p>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            <Link
              href="#"
              className="inline-flex items-center gap-0.5 text-sm font-medium text-healiu-blue hover:underline"
            >
              Read Privacy Policy
              <ChevronRight className="size-3.5" />
            </Link>
            <Link
              href="#"
              className="inline-flex items-center gap-0.5 text-sm font-medium text-healiu-blue hover:underline"
            >
              Read Terms & Conditions
              <ChevronRight className="size-3.5" />
            </Link>
          </div>
        </div>

        <div className="flex items-center justify-between gap-4 rounded-xl border border-[#E6E8EC] px-4 py-3.5">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-healiu-dark-dark">
              Anonymised data sharing · Optional
            </p>
            <p className="mt-0.5 text-sm leading-relaxed text-healiu-dark">
              Allow anonymised data to help improve platform quality. This is separate from
              your care and can be changed in Settings.
            </p>
          </div>
          <PreferenceSwitch
            checked={shareAnonymised}
            label="Anonymised data sharing"
            onChange={setShareAnonymised}
          />
        </div>
        <FieldError message={fieldErrors.anonymised_data_sharing?.[0]} />

        <p className="text-sm leading-relaxed text-healiu-dark">
          Leaving optional sharing off does not affect your care or your ability to complete
          setup.
        </p>

        {formError ? (
          <p className="text-sm text-red-500" role="alert">
            {formError}
          </p>
        ) : null}

        <ProfileFormActions
          presentation={presentation}
          onBack={onBack}
          submitLabel={
            saving ? "Saving..." : presentation === "setup" ? "Continue to review" : undefined
          }
          submitDisabled={saving || profileQuery.isLoading || !careConsent}
        />
      </form>
    </section>
  );
}
