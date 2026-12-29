import { RISK_EXPIRING_DAYS, RISK_HIGH_INACTIVE_DAYS, RISK_INACTIVE_DAYS, RISK_NEVER_STARTED_DAYS } from 'src/shared/constants';
import { RiskLevel, RiskReason } from '@academyos/enums';

export interface RiskInput {
  now: Date;
  accessSince: Date;
  endsAt: Date | null;
  lastActivityAt: Date | null;
}

export interface RiskAssessment {
  reasons: RiskReason[];
  level: RiskLevel;
  daysInactive: number;
  daysLeft: number | null;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function assessRisk(input: RiskInput): RiskAssessment | null {
  const now = input.now.getTime();
  const reasons: RiskReason[] = [];

  const since = input.lastActivityAt ?? input.accessSince;
  const daysInactive = Math.max(0, Math.floor((now - since.getTime()) / DAY_MS));
  const daysLeft = input.endsAt ? Math.max(0, Math.ceil((input.endsAt.getTime() - now) / DAY_MS)) : null;

  if (!input.lastActivityAt && daysInactive >= RISK_NEVER_STARTED_DAYS) reasons.push(RiskReason.NEVER_STARTED);
  if (input.lastActivityAt && daysInactive >= RISK_INACTIVE_DAYS) reasons.push(RiskReason.INACTIVE);

  const idle = reasons.length > 0;
  if (daysLeft !== null && daysLeft <= RISK_EXPIRING_DAYS) reasons.push(RiskReason.EXPIRING);

  if (!reasons.length) return null;

  const high = daysInactive >= RISK_HIGH_INACTIVE_DAYS || (idle && reasons.includes(RiskReason.EXPIRING));
  return { reasons, level: high ? RiskLevel.HIGH : RiskLevel.MEDIUM, daysInactive, daysLeft };
}
