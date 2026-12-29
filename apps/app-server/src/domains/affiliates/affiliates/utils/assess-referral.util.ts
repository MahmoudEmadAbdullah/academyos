import { AffiliateReferralFlag, AffiliateReferralReview } from '@academyos/constants';

export interface ReferralParty {
  id: string;
  email?: string | null;
  emailVerified?: boolean;
  phone?: string | null;
  phoneVerified?: boolean;
  internal?: boolean;
}

export interface ReferralSignals {
  sameDevice: boolean;
  sameIp: boolean;
}

export interface ReferralAssessment {
  review: AffiliateReferralReview;
  flags: AffiliateReferralFlag[];
}

export function canonicalEmail(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const email = raw.trim().toLowerCase();
  const at = email.lastIndexOf('@');
  if (at < 1) return null;
  let local = email.slice(0, at);
  let domain = email.slice(at + 1);
  if (domain === 'googlemail.com') domain = 'gmail.com';
  local = local.split('+')[0];
  if (domain === 'gmail.com') local = local.replace(/\./g, '');
  return local ? `${local}@${domain}` : null;
}

export function assessReferral(affiliate: ReferralParty, referred: ReferralParty, signals: ReferralSignals): ReferralAssessment {
  const reject: ReferralAssessment = { review: 'rejected', flags: [] };
  if (affiliate.id === referred.id) return reject;
  if (affiliate.internal || referred.internal) return reject;

  const affiliateEmail = affiliate.emailVerified ? canonicalEmail(affiliate.email) : null;
  const referredEmail = referred.emailVerified ? canonicalEmail(referred.email) : null;
  if (affiliateEmail && affiliateEmail === referredEmail) return reject;

  const affiliatePhone = affiliate.phoneVerified ? affiliate.phone?.trim() || null : null;
  const referredPhone = referred.phoneVerified ? referred.phone?.trim() || null : null;
  if (affiliatePhone && affiliatePhone === referredPhone) return reject;

  const flags: AffiliateReferralFlag[] = [];
  if (signals.sameDevice) flags.push('same_device');
  if (signals.sameIp) flags.push('same_ip');
  return { review: flags.length ? 'flagged' : 'clear', flags };
}
