"use client";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import { format, isValid, parse } from "date-fns";
import { CalendarDays } from "lucide-react";

import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import {
  useCreatePersonalInfo,
  useUpdatePersonalInfo,
} from "@/features/profile/use-personal-info";
import { useProfile } from "@/features/profile/use-profile";
import { useUploadProfilePhoto } from "@/features/profile/use-profile-photo";
import { isApiError, type FieldErrors } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/stores/auth";
import { FieldError } from "@/components/_core/field-error";
import {
  ProfileFormActions,
  profileSectionClassName,
  type ProfilePresentation,
} from "./presentation";

const genders = [
  "Female",
  "Male",
  "Non-binary",
  "Self-describe",
  "Prefer not to say",
] as const;

const totalSteps = 8;
const maxPhotoBytes = 5 * 1024 * 1024;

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

const genderValues: Record<(typeof genders)[number], string> = {
  Female: "female",
  Male: "male",
  "Non-binary": "non_binary",
  "Self-describe": "self_describe",
  "Prefer not to say": "prefer_not_to_say",
};

const knownErrorFields = ["first_name", "last_name", "date_of_birth", "gender", "phone"] as const;

function genderLabel(value: string) {
  const match = genders.find((label) => genderValues[label] === value || label === value);
  return match ?? "Female";
}

function formDate(value: string) {
  const iso = /^(\d{4})-(\d{2})-(\d{2})/.exec(value);
  if (!iso) return value;
  return `${iso[3]}/${iso[2]}/${iso[1]}`;
}

function parseFormDate(value: string) {
  const parsed = parse(value, "dd/MM/yyyy", new Date());
  return isValid(parsed) ? parsed : undefined;
}

function apiPhone(value: string) {
  const compact = value.replace(/[\s()-]/g, "");
  const local = compact.replace(/^\+2340?/, "").replace(/^0/, "");
  return `+234${local}`;
}

function initials(firstName: string, lastName: string) {
  const letters = `${firstName.trim().charAt(0)}${lastName.trim().charAt(0)}`;
  return letters.toUpperCase() || "—";
}

export function PersonalInfo({
  onBack,
  onContinue,
  presentation = "setup",
}: {
  onBack?: () => void;
  onContinue?: () => void;
  presentation?: ProfilePresentation;
}) {
  const photoInputId = useId();
  const photoInputRef = useRef<HTMLInputElement>(null);
  const photoUrlRef = useRef<string | null>(null);
  const appliedProfile = useRef(false);
  const appliedName = useRef(false);
  const accountEmail = useAuthStore((state) => state.user?.email) ?? "";
  const accountName = useAuthStore((state) => state.user?.name) ?? "";
  const profileQuery = useProfile();
  const profile = profileQuery.data?.data;
  const createPersonalInfo = useCreatePersonalInfo();
  const updatePersonalInfo = useUpdatePersonalInfo();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [dateOfBirth, setDateOfBirth] = useState("");
  const [dateOpen, setDateOpen] = useState(false);
  const [gender, setGender] = useState<(typeof genders)[number]>("Female");
  const [phone, setPhone] = useState("+234");
  const [photoUrl, setPhotoUrl] = useState<string | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const uploadPhoto = useUploadProfilePhoto();
  const saving = createPersonalInfo.isPending || updatePersonalInfo.isPending;
  const loadingProfile = profileQuery.isLoading;
  const hasPersonalInfo =
    Boolean(profile?.first_name) || Boolean(profile?.completed_steps.includes(1));

  useEffect(() => {
    if (!profile || appliedProfile.current) return;
    appliedProfile.current = true;
    if (profile.first_name) setFirstName(profile.first_name);
    if (profile.last_name) setLastName(profile.last_name);
    if (profile.date_of_birth) setDateOfBirth(formDate(profile.date_of_birth));
    if (profile.gender) setGender(genderLabel(profile.gender));
    if (profile.phone) setPhone(profile.phone);
  }, [profile]);

  useEffect(() => {
    if (appliedName.current || loadingProfile || profile?.first_name || profile?.last_name) {
      return;
    }
    appliedName.current = true;
    const [first, ...rest] = accountName.trim().split(/\s+/);
    if (first) setFirstName(first);
    if (rest.length > 0) setLastName(rest.join(" "));
  }, [accountName, loadingProfile, profile?.first_name, profile?.last_name]);

  useEffect(() => {
    photoUrlRef.current = photoUrl;
  }, [photoUrl]);

  useEffect(() => {
    return () => {
      if (photoUrlRef.current) URL.revokeObjectURL(photoUrlRef.current);
    };
  }, []);

  function setPhoto(next: string | null) {
    setPhotoUrl((current) => {
      if (current && current !== next) URL.revokeObjectURL(current);
      return next;
    });
  }

  async function handlePhotoChange(file: File | undefined) {
    if (!file || uploadPhoto.isPending) return;

    const isAllowed = file.type === "image/jpeg" || file.type === "image/png";
    if (!isAllowed) {
      setPhotoError("Use a JPG or PNG image.");
      return;
    }

    if (file.size > maxPhotoBytes) {
      setPhotoError("Photo must be 5 MB or smaller.");
      return;
    }

    setPhotoError(null);
    setPhoto(URL.createObjectURL(file));
    if (photoInputRef.current) photoInputRef.current.value = "";

    try {
      await uploadPhoto.mutateAsync(file);
    } catch (error) {
      setPhotoError(
        isApiError(error)
          ? (error.errors.photo?.[0] ?? error.message)
          : "Could not upload your photo. Check your connection and try again.",
      );
    }
  }

  function removePhoto() {
    setPhoto(null);
    setPhotoError(null);
    if (photoInputRef.current) photoInputRef.current.value = "";
  }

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

    if (!parseFormDate(dateOfBirth.trim())) {
      setFieldErrors({ date_of_birth: ["Choose your date of birth."] });
      return;
    }

    const savedGender = profile?.gender ? genderValues[genderLabel(profile.gender)] : "";
    const unchanged =
      hasPersonalInfo &&
      firstName.trim() === (profile?.first_name ?? "").trim() &&
      lastName.trim() === (profile?.last_name ?? "").trim() &&
      dateOfBirth.trim() === (profile?.date_of_birth ? formDate(profile.date_of_birth) : "") &&
      genderValues[gender] === savedGender &&
      apiPhone(phone) === (profile?.phone ? apiPhone(profile.phone) : "");

    if (unchanged) {
      onContinue?.();
      return;
    }

    const input = {
      first_name: firstName.trim(),
      last_name: lastName.trim(),
      date_of_birth: dateOfBirth.trim(),
      gender: genderValues[gender],
      phone: apiPhone(phone),
    };

    try {
      if (hasPersonalInfo) {
        await updatePersonalInfo.mutateAsync(input);
      } else {
        await createPersonalInfo.mutateAsync(input);
      }
      onContinue?.();
    } catch (error) {
      if (!isApiError(error)) {
        setFormError("Could not save your details. Check your connection and try again.");
        return;
      }

      const known: FieldErrors = {};
      const other: string[] = [];

      for (const [field, messages] of Object.entries(error.errors)) {
        if (knownErrorFields.includes(field as (typeof knownErrorFields)[number])) {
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
          Step 1 of {totalSteps} · Personal information
        </p>
        <p className="shrink-0 text-xs text-healiu-dark">0 of {totalSteps} steps done</p>
      </div>
      <div className="mt-2 flex gap-1.5" aria-hidden="true">
        {Array.from({ length: totalSteps }, (_, index) => (
          <span
            key={index}
            className={cn(
              "h-1 flex-1 rounded-full",
              index === 0 ? "bg-healiu-blue" : "bg-[#E4E7EC]",
            )}
          />
        ))}
      </div>
      </>
      ) : null}

      <h1 className={cn("text-2xl font-bold tracking-tight text-healiu-dark-dark sm:text-[1.75rem]", presentation === "setup" && "mt-5")}>
        Let&apos;s start with you
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-healiu-dark">
        Use your own details for your patient profile. Fields marked * are required.
      </p>

      <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
        <div className="flex items-center gap-3">
          <span className="flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-full bg-healiu-blue-light text-base font-semibold text-healiu-blue">
            {photoUrl || profile?.photo_url ? (
              // Local previews are blob URLs. Saved photos come back as photo_url.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={photoUrl || profile?.photo_url || ""} alt="" className="size-full object-cover" />
            ) : (
              initials(firstName, lastName)
            )}
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-healiu-dark-dark">
              Profile photo · Optional
            </p>
            <div className="mt-0.5 flex items-center gap-3">
              <label
                htmlFor={photoInputId}
                className={cn(
                  "text-sm font-medium",
                  uploadPhoto.isPending
                    ? "cursor-not-allowed text-healiu-dark-lighter"
                    : "cursor-pointer text-healiu-blue hover:underline",
                )}
              >
                {uploadPhoto.isPending ? "Uploading..." : "Upload photo"}
              </label>
              <button
                type="button"
                onClick={removePhoto}
                disabled={!photoUrl || uploadPhoto.isPending}
                className={cn(
                  "text-sm font-medium",
                  photoUrl && !uploadPhoto.isPending
                    ? "text-healiu-dark hover:text-healiu-dark-dark"
                    : "cursor-not-allowed text-healiu-dark-lighter",
                )}
              >
                Remove photo
              </button>
            </div>
            <p className="mt-0.5 text-xs leading-relaxed text-healiu-dark">
              JPG or PNG · Up to 5 MB · Remove becomes available after upload
            </p>
            {photoError ? (
              <p className="mt-1 text-xs text-red-500">{photoError}</p>
            ) : null}
            <input
              ref={photoInputRef}
              id={photoInputId}
              name="photo"
              type="file"
              accept="image/jpeg,image/png"
              disabled={uploadPhoto.isPending}
              className="sr-only"
              onChange={(event) => handlePhotoChange(event.target.files?.[0])}
            />
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="relative">
            <FieldLabel htmlFor="first-name">First name *</FieldLabel>
            <input
              id="first-name"
              name="firstName"
              value={firstName}
              onChange={(event) => {
                setFirstName(event.target.value);
                clearFieldError("first_name");
              }}
              autoComplete="given-name"
              required
              aria-invalid={Boolean(fieldErrors.first_name)}
              className={cn(fieldClassName, fieldErrors.first_name && "border-red-500")}
            />
            <FieldError message={fieldErrors.first_name?.[0]} />
          </div>
          <div className="relative">
            <FieldLabel htmlFor="last-name">Last name *</FieldLabel>
            <input
              id="last-name"
              name="lastName"
              value={lastName}
              onChange={(event) => {
                setLastName(event.target.value);
                clearFieldError("last_name");
              }}
              autoComplete="family-name"
              required
              aria-invalid={Boolean(fieldErrors.last_name)}
              className={cn(fieldClassName, fieldErrors.last_name && "border-red-500")}
            />
            <FieldError message={fieldErrors.last_name?.[0]} />
          </div>
        </div>

        <div>
          <div className="relative">
            <FieldLabel htmlFor="account-email">Account email · Verified</FieldLabel>
            <input
              id="account-email"
              name="email"
              type="email"
              value={accountEmail || profile?.email || ""}
              readOnly
              className={cn(fieldClassName, "text-healiu-dark")}
            />
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-healiu-dark">
            Verified during sign-up. This is your sign-in email. It is read-only here.
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <div className="relative">
              <FieldLabel htmlFor="date-of-birth">Date of birth *</FieldLabel>
              <Popover open={dateOpen} onOpenChange={setDateOpen}>
                <PopoverTrigger
                  id="date-of-birth"
                  type="button"
                  aria-invalid={Boolean(fieldErrors.date_of_birth)}
                  className={cn(
                    fieldClassName,
                    "flex items-center pr-10 text-left font-normal",
                    !dateOfBirth && "text-healiu-dark-lighter",
                    fieldErrors.date_of_birth && "border-red-500",
                  )}
                >
                  {dateOfBirth || "DD/MM/YYYY"}
                </PopoverTrigger>
                <PopoverContent align="start" className="w-auto p-0">
                  <Calendar
                    mode="single"
                    selected={parseFormDate(dateOfBirth)}
                    defaultMonth={parseFormDate(dateOfBirth) ?? new Date(1990, 0)}
                    captionLayout="dropdown"
                    startMonth={new Date(1900, 0)}
                    endMonth={new Date()}
                    disabled={{ after: new Date() }}
                    onSelect={(date) => {
                      if (!date) return;
                      setDateOfBirth(format(date, "dd/MM/yyyy"));
                      clearFieldError("date_of_birth");
                      setDateOpen(false);
                    }}
                  />
                </PopoverContent>
              </Popover>
              <CalendarDays className="pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2 text-healiu-dark" />
              <FieldError message={fieldErrors.date_of_birth?.[0]} />
            </div>
            <p className="mt-1.5 text-xs text-healiu-dark">DD/MM/YYYY</p>
          </div>
          <div>
            <div className="relative">
              <FieldLabel htmlFor="gender">Gender *</FieldLabel>
              <Select
                value={gender}
                onValueChange={(value) => {
                  if (!value) return;
                  setGender(value);
                  clearFieldError("gender");
                }}
                required
              >
                <SelectTrigger
                  id="gender"
                  aria-invalid={Boolean(fieldErrors.gender)}
                  className={cn(
                    fieldClassName,
                    "justify-between font-normal",
                    fieldErrors.gender && "border-red-500",
                  )}
                >
                  <SelectValue />
                </SelectTrigger>
                <SelectContent align="start" alignItemWithTrigger={false}>
                  {genders.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <FieldError message={fieldErrors.gender?.[0]} />
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-healiu-dark">
              Female, Male, Non-binary, Self-describe or Prefer not to say
            </p>
          </div>
        </div>

        <div>
          <div className="relative">
            <FieldLabel htmlFor="phone">Your phone number *</FieldLabel>
            <input
              id="phone"
              name="phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              value={phone}
              onChange={(event) => {
                setPhone(event.target.value);
                clearFieldError("phone");
              }}
              required
              aria-invalid={Boolean(fieldErrors.phone)}
              className={cn(fieldClassName, fieldErrors.phone && "border-red-500")}
            />
            <FieldError message={fieldErrors.phone?.[0]} />
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-healiu-dark">
            Nigeria (+234) · Enter 10 digits after +234; omit the leading 0.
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
          submitDisabled={saving || loadingProfile}
          submitLabel={saving ? "Saving..." : undefined}
        />
      </form>
    </section>
  );
}
