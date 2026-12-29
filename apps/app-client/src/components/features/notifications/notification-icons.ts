import {
  IconAlertTriangle,
  IconSparkles,
  IconBell,
  IconCalendarOff,
  IconCash,
  IconCreditCard,
  IconRefresh,
  IconWallet,
  IconDevices,
  IconHourglass,
  IconPencilCheck,
  IconReceipt,
  IconStar,
  type TablerIcon,
} from "@easy-edu/icons";

const TYPE_ICONS: Record<string, TablerIcon> = {
  "order.needs_review": IconReceipt,
  "order.paid": IconCash,
  "review.pending": IconStar,
  "sharing.alert": IconDevices,
  "essays.graded": IconPencilCheck,
  "subscription.expiring": IconHourglass,
  "whatsapp.broken": IconAlertTriangle,
  "subscription.renewed": IconRefresh,
  "subscription.expired": IconCalendarOff,
  "assistant.reply_ready": IconSparkles,
  "account.topup_approved": IconWallet,
  "account.topup_rejected": IconAlertTriangle,
  "account.payment_paid": IconCreditCard,
};

export const notificationIcon = (type: string): TablerIcon => TYPE_ICONS[type] ?? IconBell;
