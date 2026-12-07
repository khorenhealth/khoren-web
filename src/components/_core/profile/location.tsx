"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Info } from "lucide-react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useNigeriaState, useNigeriaStates } from "@/features/locations/use-nigeria-locations";
import { useSaveHomeVisit } from "@/features/profile/use-location";
import { useProfile } from "@/features/profile/use-profile";
import { isApiError, type FieldErrors } from "@/lib/api/client";

import { FieldError } from "@/components/_core/field-error";
import {
  ProfileFormActions,
  profileSectionClassName,
  type ProfilePresentation,
} from "./presentation";
import { cn } from "@/lib/utils";

const totalSteps = 8;
const currentStep = 2;

const fieldClassName =
  "h-12 w-full rounded-xl border border-[#E6E8EC] bg-white px-4 text-sm text-healiu-dark-dark outline-none transition-colors placeholder:text-healiu-dark-lighter focus:border-healiu-blue";

const addressErrorFields = [
  "street_address",
  "state",
  "local_government_area",
  "country",
  "landmark",
  "access_directions",
] as const;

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

export function Location({
  onBack,
  onContinue,
  presentation = "setup",
}: {
  onBack?: () => void;
  onContinue?: () => void;
  presentation?: ProfilePresentation;
}) {
  const [street, setStreet] = useState("");
  const [stateId, setStateId] = useState("lagos");
  const [localGovernment, setLocalGovernment] = useState("");
  const [landmark, setLandmark] = useState("");
  const [accessNotes, setAccessNotes] = useState("");
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const appliedProfile = useRef(false);
  const savedArea = useRef<string | null>(null);
  const profileQuery = useProfile();
  const saveHomeVisit = useSaveHomeVisit();
  const statesQuery = useNigeriaStates();
  const stateQuery = useNigeriaState(stateId);
  const states = statesQuery.data ?? [];
  const areas = stateQuery.data?.lgas;
  const profile = profileQuery.data?.data;
  const homeVisit = profile?.home_visit;
  const hasHomeVisit =
    Boolean(homeVisit?.street_address?.trim()) || Boolean(profile?.completed_steps.includes(2));
  const areaLabel = stateQuery.data?.administrativeDivisionLabel ?? "Local government area";
  const saving = saveHomeVisit.isPending;

  useEffect(() => {
    if (appliedProfile.current || !homeVisit || states.length === 0) return;
    appliedProfile.current = true;
    if (homeVisit.street_address) setStreet(homeVisit.street_address);
    if (homeVisit.landmark) setLandmark(homeVisit.landmark);
    if (homeVisit.access_directions) setAccessNotes(homeVisit.access_directions);
    if (homeVisit.local_government_area) {
      savedArea.current = homeVisit.local_government_area;
      setLocalGovernment(homeVisit.local_government_area);
    }
    const match = states.find(
      (state) => state.name.toLowerCase() === homeVisit.state?.trim().toLowerCase(),
    );
    if (match) setStateId(match.id);
  }, [homeVisit, states]);

  useEffect(() => {
    if (!areas?.length) return;
    setLocalGovernment((current) => {
      if (areas.includes(current)) return current;
      if (savedArea.current && areas.includes(savedArea.current)) {
        const next = savedArea.current;
        savedArea.current = null;
        return next;
      }
      return areas[0];
    });
  }, [areas]);

  function clearFieldError(field: string) {
    setFieldErrors((current) => {
      if (!current[field]) return current;
      const next = { ...current };
      delete next[field];
      return next;
    });
  }

  function handleStateChange(nextStateId: string) {
    savedArea.current = null;
    setStateId(nextStateId);
    setLocalGovernment("");
    clearFieldError("state");
    clearFieldError("local_government_area");
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setFieldErrors({});

    const stateName = states.find((state) => state.id === stateId)?.name ?? "";
    if (!street.trim() || !stateName || !localGovernment) {
      setFormError("Add your street, state, and local government area.");
      return;
    }

    const unchanged =
      hasHomeVisit &&
      street.trim() === (homeVisit?.street_address ?? "").trim() &&
      stateName.trim().toLowerCase() === (homeVisit?.state ?? "").trim().toLowerCase() &&
      localGovernment.trim() === (homeVisit?.local_government_area ?? "").trim() &&
      (homeVisit?.country ?? "").trim().toLowerCase() === "nigeria" &&
      landmark.trim() === (homeVisit?.landmark ?? "").trim() &&
      accessNotes.trim() === (homeVisit?.access_directions ?? "").trim();

    if (unchanged) {
      onContinue?.();
      return;
    }

    try {
      await saveHomeVisit.mutateAsync({
        street_address: street.trim(),
        state: stateName,
        local_government_area: localGovernment,
        country: "Nigeria",
        landmark: landmark.trim() || null,
        access_directions: accessNotes.trim() || null,
      });
      onContinue?.();
    } catch (error) {
      if (!isApiError(error)) {
        setFormError("Could not save your address. Check your connection and try again.");
        return;
      }

      const known: FieldErrors = {};
      const other: string[] = [];
      for (const [field, messages] of Object.entries(error.errors)) {
        if (addressErrorFields.includes(field as (typeof addressErrorFields)[number])) {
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
          Step {currentStep} of {totalSteps} · Home visit address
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
        Where can we visit you?
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-healiu-dark">
        Add the address you would use for home visits. Fields marked * are required.
      </p>

      <form
        className="mt-6 space-y-5"
        onSubmit={handleSubmit}
      >
        <div className="flex gap-3 rounded-xl bg-healiu-blue-light px-4 py-3">
          <Info className="mt-0.5 size-4 shrink-0 text-healiu-blue" strokeWidth={2.25} />
          <div>
            <p className="text-sm font-semibold text-healiu-dark-dark">
              Your home visit location
            </p>
            <p className="mt-0.5 text-sm leading-relaxed text-healiu-dark">
              This helps with planning if you book a visit. Adding an address does not
              create an appointment.
            </p>
          </div>
        </div>

        <div className="relative">
          <FieldLabel htmlFor="street-address">Street address *</FieldLabel>
          <input
            id="street-address"
            name="street"
            value={street}
            onChange={(event) => {
              setStreet(event.target.value);
              clearFieldError("street_address");
            }}
            autoComplete="street-address"
            required
            aria-invalid={Boolean(fieldErrors.street_address)}
            className={cn(fieldClassName, fieldErrors.street_address && "border-red-500")}
          />
          <FieldError message={fieldErrors.street_address?.[0]} />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <div className="relative">
              <FieldLabel htmlFor="state">State *</FieldLabel>
              <Select
                value={states.some((state) => state.id === stateId) ? stateId : null}
                onValueChange={(value) => {
                  if (!value) return;
                  handleStateChange(value);
                }}
                required
              >
                <SelectTrigger
                  id="state"
                  disabled={statesQuery.isLoading}
                  aria-invalid={Boolean(fieldErrors.state)}
                  className={cn(
                    fieldClassName,
                    "justify-between font-normal",
                    fieldErrors.state && "border-red-500",
                  )}
                >
                  <SelectValue placeholder={statesQuery.isLoading ? "Loading states..." : "Select"}>
                    {(value) => states.find((state) => state.id === value)?.name ?? "Select"}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent align="start" alignItemWithTrigger={false}>
                  {states.map((state) => (
                    <SelectItem key={state.id} value={state.id}>
                      {state.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <FieldError message={fieldErrors.state?.[0]} />
            <p className="mt-1.5 text-xs text-healiu-dark">
              {stateQuery.data?.capital ? `Capital: ${stateQuery.data.capital}` : "\u00a0"}
            </p>
          </div>
          <div className="relative">
            <FieldLabel htmlFor="local-government">{areaLabel} *</FieldLabel>
            <Select
              value={areas?.includes(localGovernment) ? localGovernment : null}
              onValueChange={(value) => {
                if (!value) return;
                setLocalGovernment(value);
                clearFieldError("local_government_area");
              }}
              required
            >
              <SelectTrigger
                id="local-government"
                disabled={stateQuery.isLoading || !areas?.length}
                aria-invalid={Boolean(fieldErrors.local_government_area)}
                className={cn(
                  fieldClassName,
                  "justify-between font-normal",
                  fieldErrors.local_government_area && "border-red-500",
                )}
              >
                <SelectValue placeholder={stateQuery.isLoading ? "Loading..." : "Select"} />
              </SelectTrigger>
              <SelectContent align="start" alignItemWithTrigger={false}>
                {areas?.map((area) => (
                  <SelectItem key={area} value={area}>
                    {area}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <FieldError message={fieldErrors.local_government_area?.[0]} />
          </div>
        </div>
        {statesQuery.isError || stateQuery.isError ? (
          <p className="text-xs text-red-500">
            Could not load locations. Check your connection and try again.
          </p>
        ) : null}

        <div>
          <div className="relative">
            <FieldLabel htmlFor="country">Country</FieldLabel>
            <input
              id="country"
              name="country"
              value="Nigeria"
              readOnly
              autoComplete="country-name"
              aria-invalid={Boolean(fieldErrors.country)}
              className={cn(fieldClassName, "text-healiu-dark", fieldErrors.country && "border-red-500")}
            />
            <FieldError message={fieldErrors.country?.[0]} />
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-healiu-dark">
            Home visits are currently available in supported Nigerian locations.
          </p>
        </div>

        <div>
          <div className="relative">
            <FieldLabel htmlFor="landmark">Landmark (Optional)</FieldLabel>
            <input
              id="landmark"
              name="landmark"
              value={landmark}
              onChange={(event) => {
                setLandmark(event.target.value);
                clearFieldError("landmark");
              }}
              placeholder="Enter landmark"
              aria-invalid={Boolean(fieldErrors.landmark)}
              className={cn(fieldClassName, fieldErrors.landmark && "border-red-500")}
            />
            <FieldError message={fieldErrors.landmark?.[0]} />
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-healiu-dark">
            A nearby building, junction or place that helps us find you.
          </p>
        </div>

        <div>
          <div className="relative">
            <FieldLabel htmlFor="access-notes">
              Access & accessibility directions (Optional)
            </FieldLabel>
            <input
              id="access-notes"
              name="accessNotes"
              value={accessNotes}
              onChange={(event) => {
                setAccessNotes(event.target.value);
                clearFieldError("access_directions");
              }}
              placeholder="Enter access & accessibility directions"
              aria-invalid={Boolean(fieldErrors.access_directions)}
              className={cn(fieldClassName, fieldErrors.access_directions && "border-red-500")}
            />
            <FieldError message={fieldErrors.access_directions?.[0]} />
          </div>
          <p className="mt-1.5 text-xs leading-relaxed text-healiu-dark">
            For example, gate access, stairs, a lift or mobility support you may need.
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
          submitDisabled={saving || statesQuery.isLoading || stateQuery.isLoading}
          submitLabel={saving ? "Saving..." : undefined}
        />
      </form>
    </section>
  );
}
