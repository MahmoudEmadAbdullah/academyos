import type { SupportChannel, SupportChannelKind } from "./site-api";

export type ContactResult = { status: "success" } | { status: "error"; message: string | null; field?: "phone" | "email" };

export const CARD_KINDS: readonly SupportChannelKind[] = ["phone", "whatsapp", "email", "address"];

export const isCardKind = (channel: SupportChannel) => CARD_KINDS.includes(channel.kind);

export function channelHref(channel: SupportChannel): string {
  switch (channel.kind) {
    case "phone":
      return `tel:${channel.value}`;
    case "whatsapp":
      return `https://wa.me/${channel.value.replace(/\D/g, "")}`;
    case "email":
      return `mailto:${channel.value}`;
    case "address":
      return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(channel.value)}`;
    default:
      return channel.value;
  }
}

export const opensNewTab = (channel: SupportChannel) => channel.kind !== "phone" && channel.kind !== "email";

export function channelText(channel: SupportChannel, locale: string): string {
  if (channel.kind === "address") return (locale === "en" && channel.valueEn) || channel.value;
  if ((channel.kind === "phone" || channel.kind === "whatsapp") && /^\+20\d{10}$/.test(channel.value)) {
    const digits = channel.value.slice(3);
    return `+20 ${digits.slice(0, 2)} ${digits.slice(2, 6)} ${digits.slice(6)}`;
  }
  if (channel.kind === "phone" || channel.kind === "whatsapp" || channel.kind === "email") return channel.value;
  return channel.value.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "");
}
