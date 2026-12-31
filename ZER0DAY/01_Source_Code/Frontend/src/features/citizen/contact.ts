import type {
  ContactPreferences,
  Message,
  NotificationChannel,
} from "./api/contracts";

export type ContactChoice = {
  channel: NotificationChannel;
  destination: string;
  consent: boolean;
};
export const manual: ContactChoice = {
  channel: "manual",
  destination: "",
  consent: false,
};

export function changeChoice(
  choice: ContactChoice,
  change: Partial<ContactChoice>,
) {
  const next = { ...choice, ...change };
  if (
    next.channel !== choice.channel ||
    next.destination !== choice.destination
  )
    next.consent = false;
  return next;
}

function digits(value: string) {
  return value
    .trim()
    .replace(/[०-९]/g, (n) => String(n.charCodeAt(0) - 2406))
    .replace(/^\+91[ -]?/, "");
}
export function validMobile(value: string) {
  return /^[6-9]\d{9}$/.test(digits(value));
}
export function validEmail(value: string) {
  return /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/.test(value.trim());
}

export function preferences(
  choice: ContactChoice,
  preferred_language: Message["language"],
): ContactPreferences | null {
  const { channel, destination, consent } = choice;
  if (!consent || channel === "manual")
    return {
      preferred_language,
      preferred_channel: "manual",
      notification_consent: false,
    };
  const base = {
    preferred_language,
    preferred_channel: channel,
    notification_consent: true,
  };
  if (channel === "email")
    return validEmail(destination)
      ? { ...base, email: destination.trim() }
      : null;
  return validMobile(destination)
    ? { ...base, phone: "+91" + digits(destination) }
    : null;
}
