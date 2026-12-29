import { SUBDOMAIN_COOLDOWN_DAYS } from "@/lib/constants/platforms.constant";

const DAY_MS = 86_400_000;

export type SubdomainCooldown = {
  locked: boolean;
  daysLeft: number;
  availableAt: Date | null;
};

export function subdomainCooldown(
  changedAt?: string | Date | null,
): SubdomainCooldown {
  const free: SubdomainCooldown = {
    locked: false,
    daysLeft: 0,
    availableAt: null,
  };

  if (!changedAt) return free;

  const changed = changedAt instanceof Date ? changedAt : new Date(changedAt);
  if (Number.isNaN(changed.getTime())) return free;

  const nextAllowed = changed.getTime() + SUBDOMAIN_COOLDOWN_DAYS * DAY_MS;
  const remaining = nextAllowed - Date.now();
  if (remaining <= 0) return free;

  return {
    locked: true,
    daysLeft: Math.ceil(remaining / DAY_MS),
    availableAt: new Date(nextAllowed),
  };
}
