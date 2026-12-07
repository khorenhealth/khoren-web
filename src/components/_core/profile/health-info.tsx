"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Info } from "lucide-react";

import { FieldError } from "@/components/_core/field-error";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useSaveMedicalInformation } from "@/features/profile/use-health-info";
import { useProfile } from "@/features/profile/use-profile";
import { isApiError, type FieldErrors } from "@/lib/api/client";

import { ctaPrimaryStyle } from "@/components/_core/landing-pages/shared/cta-button-styles";
import {
  ProfileFormActions,
  profileSectionClassName,
  type ProfilePresentation,
} from "./presentation";
import { cn } from "@/lib/utils";

const totalSteps = 8;
const currentStep = 3;

const bloodGroups = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-", "Unknown"] as const;

const allergyStatuses = [
  { value: "known", label: "Known allergies" },
  { value: "none", label: "None known" },
  { value: "unknown", label: "Unknown" },
] as const;

type AllergyStatus = (typeof allergyStatuses)[number]["value"];

const bloodGroupApi = {
  "A+": "a_positive",
  "A-": "a_negative",
  "B+": "b_positive",
  "B-": "b_negative",
  "AB+": "ab_positive",
  "AB-": "ab_negative",
  "O+": "o_positive",
  "O-": "o_negative",
  Unknown: "unknown",
} as const;

const allergyStatusApi = {
  known: "known_allergies",
  none: "none_known",
  unknown: "unknown",
} as const;

const medicalErrorFields = [
  "primary_condition",
  "blood_group",
  "allergy_status",
  "known_allergies",
  "other_conditions",
] as const;

function bloodGroupLabel(value: string | null | undefined) {
  if (!value) return "";
  const normalized = value.trim().toLowerCase();
  return bloodGroups.find((group) => group === value || bloodGroupApi[group] === normalized) ?? "";
}

function allergyStatusFromApi(value: string | null | undefined): AllergyStatus | null {
  const normalized = value?.trim().toLowerCase().replace(/[\s-]+/g, "_");
  if (normalized === "known" || normalized === "known_allergies") return "known";
  if (normalized === "none" || normalized === "none_known") return "none";
  if (normalized === "unknown") return "unknown";
  return null;
}

const fieldClassName =
  "h-12 w-full rounded-xl border border-[#E6E8EC] bg-white px-4 text-sm text-healiu-dark-dark outline-none transition-colors placeholder:text-healiu-dark-lighter focus:border-healiu-blue";

function FieldLabel({
  htmlFor,
  children,
}: {
  htmlFor: string;
  children: React.ReactNode;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className="absolute -top-2.5 left-3 z-10 bg-white px-1.5 text-xs font-medium text-healiu-dark"
    >
      {children}
    </label>
  );
}

export function HealthInfo({
  onBack,
  onContinue,
  presentation = "setup",
}: {
  onBack?: () => void;
  onContinue?: () => void;
  presentation?: ProfilePresentation;
}) {
  const [condition, setCondition] = useState("");
  const [bloodGroup, setBloodGroup] = useState("");
  const [allergyStatus, setAllergyStatus] = useState<AllergyStatus>("known");
  const [knownAllergies, setKnownAllergies] = useState("");
  const [otherConditions, setOtherConditions] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const appliedProfile = useRef(false);
  const profileQuery = useProfile();
  const saveMedicalInformation = useSaveMedicalInformation();
  const profile = profileQuery.data?.data;
  const medical = profile?.medical_information;
  const hasMedicalInfo =
    Boolean(medical?.primary_condition?.trim()) || Boolean(profile?.completed_steps.includes(3));
  const saving = saveMedicalInformation.isPending;

  useEffect(() => {
    if (appliedProfile.current || !medical) return;
    const hasSaved = Object.values(medical).some((value) => Boolean(value?.trim()));
    if (!hasSaved) return;
    appliedProfile.current = true;
    if (medical.primary_condition) setCondition(medical.primary_condition);
    const savedBloodGroup = bloodGroupLabel(medical.blood_group);
    if (savedBloodGroup) setBloodGroup(savedBloodGroup);
    const savedAllergyStatus = allergyStatusFromApi(medical.allergy_status);
    if (savedAllergyStatus) setAllergyStatus(savedAllergyStatus);
    if (medical.known_allergies) setKnownAllergies(medical.known_allergies);
    if (medical.other_conditions) setOtherConditions(medical.other_conditions);
  }, [medical]);

  function clearFieldError(field: string) {
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const nextErrors: FieldErrors = {};
    if (!condition.trim()) {
      nextErrors.primary_condition = ["Add the primary condition or reason for care."];
    }
    if (!bloodGroup) nextErrors.blood_group = ["Choose a blood group."];
    if (allergyStatus === "known" && !knownAllergies.trim()) {
      nextErrors.known_allergies = ["List the known allergies."];
    }
    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    const knownAllergiesValue = allergyStatus === "known" ? knownAllergies.trim() : "";
    const unchanged =
      hasMedicalInfo &&
      condition.trim() === (medical?.primary_condition ?? "").trim() &&
      bloodGroup === bloodGroupLabel(medical?.blood_group) &&
      allergyStatus === allergyStatusFromApi(medical?.allergy_status) &&
      knownAllergiesValue === (medical?.known_allergies ?? "").trim() &&
      otherConditions.trim() === (medical?.other_conditions ?? "").trim();

    if (unchanged) {
      onContinue?.();
      return;
    }

    try {
      await saveMedicalInformation.mutateAsync({
        primary_condition: condition.trim(),
        blood_group: bloodGroupApi[bloodGroup as (typeof bloodGroups)[number]],
        allergy_status: allergyStatusApi[allergyStatus],
        known_allergies: knownAllergiesValue || null,
        other_conditions: otherConditions.trim() || null,
      });
      onContinue?.();
    } catch (error) {
      if (!isApiError(error)) {
        setFormError("Could not save your health details. Check your connection and try again.");
        return;
      }

      const known: FieldErrors = {};
      const other: string[] = [];
      for (const [field, messages] of Object.entries(error.errors)) {
        if (medicalErrorFields.includes(field as (typeof medicalErrorFields)[number])) {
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
          Step {currentStep} of {totalSteps} · Medical information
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
        Tell us about your health
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-healiu-dark">
        Share what you know. You can choose Unknown rather than guess.{" "}
        <span className="text-healiu-dark-dark">*</span> Required.
      </p>

      <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
        <div className="flex gap-3 rounded-xl bg-healiu-blue-light px-4 py-3">
          <Info className="mt-0.5 size-4 shrink-0 text-healiu-blue" strokeWidth={2.25} />
          <div>
            <p className="text-sm font-semibold text-healiu-dark-dark">
              Self-reported information
            </p>
            <p className="mt-0.5 text-sm leading-relaxed text-healiu-dark">
              These details are provided by you, not clinically verified. A care provider
              reviews them when arranging your care.
            </p>
          </div>
        </div>

        <div className="relative">
          <FieldLabel htmlFor="primary-condition">
            Primary condition or reason for care *
          </FieldLabel>
          <input
            id="primary-condition"
            name="condition"
            value={condition}
            onChange={(event) => {
              setCondition(event.target.value);
              clearFieldError("primary_condition");
            }}
            required
            aria-invalid={Boolean(fieldErrors.primary_condition)}
            className={cn(fieldClassName, fieldErrors.primary_condition && "border-red-500")}
          />
          <FieldError message={fieldErrors.primary_condition?.[0]} />
        </div>

        <div>
          <div className="relative">
            <FieldLabel htmlFor="blood-group">Blood group *</FieldLabel>
            <Select
              value={bloodGroup || null}
              onValueChange={(value) => {
                if (!value) return;
                setBloodGroup(value);
                clearFieldError("blood_group");
              }}
              required
            >
              <SelectTrigger
                id="blood-group"
                aria-invalid={Boolean(fieldErrors.blood_group)}
                className={cn(
                  fieldClassName,
                  "justify-between font-normal",
                  fieldErrors.blood_group && "border-red-500",
                )}
              >
                <SelectValue placeholder="Select" />
              </SelectTrigger>
              <SelectContent align="start" alignItemWithTrigger={false}>
                {bloodGroups.map((group) => (
                  <SelectItem key={group} value={group}>
                    {group}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <FieldError message={fieldErrors.blood_group?.[0]} />
          <p className="mt-1.5 text-xs leading-relaxed text-healiu-dark">
            Options: A+, A-, B+, B-, AB+, AB-, O+, O- or Unknown.
          </p>
        </div>

        <fieldset>
          <legend className="text-sm font-medium text-healiu-dark">Allergy status *</legend>
          <div className="mt-2 grid grid-cols-3 gap-2">
            {allergyStatuses.map((status) => {
              const selected = allergyStatus === status.value;

              return (
                <button
                  key={status.value}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setAllergyStatus(status.value);
                    clearFieldError("allergy_status");
                    if (status.value !== "known") clearFieldError("known_allergies");
                  }}
                  className={cn(
                    "h-11 rounded-xl border text-sm font-medium transition-colors",
                    selected
                      ? "border-transparent text-white"
                      : "border-[#E6E8EC] bg-white text-healiu-dark-dark hover:border-healiu-blue hover:text-healiu-blue",
                  )}
                  style={selected ? ctaPrimaryStyle : undefined}
                >
                  {status.label}
                </button>
              );
            })}
          </div>
          <FieldError message={fieldErrors.allergy_status?.[0]} />
        </fieldset>

        {allergyStatus === "known" ? (
          <div>
            <div className="relative">
              <FieldLabel htmlFor="known-allergies">Known allergies *</FieldLabel>
              <input
                id="known-allergies"
                name="knownAllergies"
                value={knownAllergies}
                onChange={(event) => {
                  setKnownAllergies(event.target.value);
                  clearFieldError("known_allergies");
                }}
                required
                aria-invalid={Boolean(fieldErrors.known_allergies)}
                className={cn(fieldClassName, fieldErrors.known_allergies && "border-red-500")}
              />
              <FieldError message={fieldErrors.known_allergies?.[0]} />
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-healiu-dark">
              You can list a few, such as Penicillin, Peanuts, and Pollen.
            </p>
          </div>
        ) : null}

        <div>
          <div className="relative">
            <FieldLabel htmlFor="other-conditions">
              Other relevant conditions (Optional)
            </FieldLabel>
            <input
              id="other-conditions"
              name="otherConditions"
              value={otherConditions}
              onChange={(event) => {
                setOtherConditions(event.target.value);
                clearFieldError("other_conditions");
              }}
              placeholder="Enter other relevant conditions"
              aria-invalid={Boolean(fieldErrors.other_conditions)}
              className={cn(fieldClassName, fieldErrors.other_conditions && "border-red-500")}
            />
            <FieldError message={fieldErrors.other_conditions?.[0]} />
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-healiu-dark">
            Any other conditions or health concerns you would like the care team to know.
          </p>
        </div>

        {formError ? (
          <p className="text-sm text-red-500" role="alert">
            {formError}
          </p>
        ) : null}

        <ProfileFormActions
          presentation={presentation}
          onBack={onBack}
          submitDisabled={saving || profileQuery.isLoading}
          submitLabel={saving ? "Saving..." : undefined}
        />
      </form>
    </section>
  );
}
