"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

import { useSaveNotifications, type SaveNotificationsInput } from "@/features/profile/use-notification";
import { useProfile, type ProfileNotifications } from "@/features/profile/use-profile";
import { isApiError } from "@/lib/api/client";

import {
  ProfileFormActions,
  profileSectionClassName,
  type ProfilePresentation,
} from "./presentation";
import { cn } from "@/lib/utils";

const totalSteps = 8;
const currentStep = 6;

const updates = [
  {
    key: "visitReminders",
    title: "Visit reminders",
    description: "Reminders before a home visit you have booked.",
  },
  {
    key: "medicationReminders",
    title: "Medication reminders",
    description: "Reminders when a medication schedule is set up with your care team.",
  },
  {
    key: "visitReports",
    title: "Visit reports ready",
    description: "Let me know when a new visit report is available.",
  },
  {
    key: "clinicalAlerts",
    title: "Clinical alerts",
    description: "Important updates about my care when available.",
  },
] as const;

type UpdateKey = (typeof updates)[number]["key"];

const channels = [
  { key: "email", label: "Email" },
  { key: "sms", label: "SMS" },
  { key: "inApp", label: "In-app" },
] as const;

type ChannelKey = (typeof channels)[number]["key"];

function displayPhone(value: string | null | undefined) {
  if (!value) return null;
  const local = value.replace(/\D/g, "").replace(/^234/, "").replace(/^0/, "");
  if (!/^[1-9]\d{9}$/.test(local)) return value;
  return `+234 ${local.slice(0, 3)} ${local.slice(3, 6)} ${local.slice(6)}`;
}

function sameNotifications(input: SaveNotificationsInput, saved: ProfileNotifications | undefined) {
  if (!saved) return false;
  return (
    input.visit_reminders === saved.visit_reminders &&
    input.medication_reminders === saved.medication_reminders &&
    input.visit_reports_ready === saved.visit_reports_ready &&
    input.clinical_alerts === saved.clinical_alerts &&
    input.channels.email === saved.channels.email &&
    input.channels.sms === saved.channels.sms &&
    input.channels.in_app === saved.channels.in_app &&
    input.promotions === saved.promotions
  );
}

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
          checked
            ? "border-healiu-blue bg-healiu-blue"
            : "border-[#D5DCE6] bg-[#EEF1F6]",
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

export function Notification({
  onBack,
  onContinue,
  presentation = "setup",
}: {
  onBack?: () => void;
  onContinue?: () => void;
  presentation?: ProfilePresentation;
}) {
  const [preferences, setPreferences] = useState<Record<UpdateKey, boolean>>({
    visitReminders: true,
    medicationReminders: true,
    visitReports: true,
    clinicalAlerts: true,
  });
  const [selectedChannels, setSelectedChannels] = useState<Record<ChannelKey, boolean>>({
    email: true,
    sms: true,
    inApp: true,
  });
  const [promotions, setPromotions] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const appliedProfile = useRef(false);
  const profileQuery = useProfile();
  const saveNotifications = useSaveNotifications();
  const profile = profileQuery.data?.data;
  const saving = saveNotifications.isPending;
  const contactEmail = profile?.email;
  const contactPhone = displayPhone(profile?.phone);
  const channelDetails = [
    contactEmail ? `Email: ${contactEmail}` : null,
    contactPhone ? `SMS: ${contactPhone}` : null,
  ]
    .filter(Boolean)
    .join(" · ");

  useEffect(() => {
    const saved = profile?.notifications;
    if (appliedProfile.current || !saved) return;
    appliedProfile.current = true;
    setPreferences({
      visitReminders: saved.visit_reminders,
      medicationReminders: saved.medication_reminders,
      visitReports: saved.visit_reports_ready,
      clinicalAlerts: saved.clinical_alerts,
    });
    setSelectedChannels({
      email: saved.channels.email,
      sms: saved.channels.sms,
      inApp: saved.channels.in_app,
    });
    setPromotions(saved.promotions);
  }, [profile]);

  function toggleChannel(key: ChannelKey) {
    setSelectedChannels((current) => ({ ...current, [key]: !current[key] }));
  }

  function notificationInput(): SaveNotificationsInput {
    return {
      visit_reminders: preferences.visitReminders,
      medication_reminders: preferences.medicationReminders,
      visit_reports_ready: preferences.visitReports,
      clinical_alerts: preferences.clinicalAlerts,
      channels: {
        email: selectedChannels.email,
        sms: selectedChannels.sms,
        in_app: selectedChannels.inApp,
      },
      promotions,
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const input = notificationInput();
    if (
      profile?.completed_steps.includes(6) &&
      sameNotifications(input, profile.notifications)
    ) {
      onContinue?.();
      return;
    }

    try {
      await saveNotifications.mutateAsync(input);
      onContinue?.();
    } catch (error) {
      const fieldMessage = isApiError(error) ? Object.values(error.errors).flat()[0] : undefined;
      setFormError(
        fieldMessage ??
          (isApiError(error)
            ? error.message
            : "Could not save your notification preferences. Check your connection and try again."),
      );
    }
  }

  return (
    <section className={profileSectionClassName(presentation)}>
      {presentation === "setup" ? (
      <>
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold text-healiu-blue sm:text-sm">
          Step {currentStep} of {totalSteps} · Notifications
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
        Stay informed, your way
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-healiu-dark">
        Choose the updates you&apos;d like to receive. These preferences do not create
        visits or medication schedules.
      </p>

      <form className="mt-6 space-y-5" onSubmit={handleSubmit}>
        <div className="space-y-3">
          {updates.map((update) => (
            <div
              key={update.key}
              className="flex items-center justify-between gap-4 rounded-xl border border-[#E6E8EC] px-4 py-3.5"
            >
              <div className="min-w-0">
                <p className="text-sm font-semibold text-healiu-dark-dark">{update.title}</p>
                <p className="mt-0.5 text-sm leading-relaxed text-healiu-dark">
                  {update.description}
                </p>
              </div>
              <PreferenceSwitch
                checked={preferences[update.key]}
                label={update.title}
                onChange={(checked) =>
                  setPreferences((current) => ({ ...current, [update.key]: checked }))
                }
              />
            </div>
          ))}
        </div>

        <fieldset>
          <legend className="text-sm font-semibold text-healiu-dark-dark">
            Communication channels
          </legend>
          <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
            {channels.map((channel) => (
              <label
                key={channel.key}
                className="flex items-center gap-2 text-sm text-healiu-dark-dark"
              >
                <input
                  type="checkbox"
                  checked={selectedChannels[channel.key]}
                  onChange={() => toggleChannel(channel.key)}
                  className="size-4 rounded border-border accent-healiu-blue"
                />
                {channel.label}
              </label>
            ))}
          </div>
          <p className="mt-2 text-xs leading-relaxed text-healiu-dark">
            {channelDetails ? `${channelDetails}. ` : null}
            In-app updates appear in your dashboard. Essential account and service messages
            may still be sent.
          </p>
        </fieldset>

        <div className="flex items-center justify-between gap-4 rounded-xl border border-[#E6E8EC] px-4 py-3.5">
          <div className="min-w-0">
            <p className="text-sm font-semibold text-healiu-dark-dark">
              Promotions & tips (Optional)
            </p>
            <p className="mt-0.5 text-sm leading-relaxed text-healiu-dark">
              I&apos;d like health tips and promotional updates by my selected channels. You
              can opt out anytime.
            </p>
          </div>
          <PreferenceSwitch
            checked={promotions}
            label="Promotions and tips"
            onChange={setPromotions}
          />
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
