import { createHash, randomBytes, randomInt } from 'node:crypto';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { parsePhoneNumberFromString } from 'libphonenumber-js';
import { JOIN_CODE_ALPHABET, JOIN_CODE_LENGTH } from 'src/shared/constants';
import { InvitationChannel, PlatformAction, PlatformInvitationStatus } from '@academyos/enums';

export interface TeamActor {
  userId: string;
  isOwner: boolean;
  roleId: string;
  actions: PlatformAction[];
}

export function assertCanGrant(actor: TeamActor, actions: readonly string[]): void {
  if (actor.isOwner) return;

  const mine = new Set<string>(actor.actions);
  if (actions.some((action) => !mine.has(action))) {
    throw new ForbiddenException({
      code: 'CANNOT_GRANT',
      message: 'لا يمكنك منح أو تعديل صلاحيات لا تملكها',
    });
  }
}

export interface NormalizedIdentifier {
  channel: InvitationChannel;
  identifier: string;
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function normalizeIdentifier(raw: string): NormalizedIdentifier {
  const value = (raw ?? '').trim();

  if (value.includes('@')) {
    const email = value.toLowerCase();
    if (!EMAIL.test(email) || email.length > 254) throw new BadRequestException('البريد الإلكتروني غير صحيح');
    return { channel: InvitationChannel.EMAIL, identifier: email };
  }

  const digits = value.replace(/[\s()-]/g, '').replace(/^00/, '+');
  const parsed = digits.startsWith('+')
    ? parsePhoneNumberFromString(digits)
    : /^01\d{9}$/.test(digits)
      ? parsePhoneNumberFromString(digits, 'EG')
      : undefined;

  if (!parsed?.isValid()) {
    throw new BadRequestException('يُرجى إدخال بريد إلكتروني، أو رقم هاتف بالصيغة الدولية (مثل ‎+201012345678)');
  }
  return { channel: InvitationChannel.PHONE, identifier: parsed.number };
}

export function maskIdentifier(channel: InvitationChannel, identifier: string): string {
  if (channel === InvitationChannel.EMAIL) {
    const [name, domain] = identifier.split('@');
    return `${name.slice(0, 1)}***@${domain}`;
  }
  return `${identifier.slice(0, 3)}•••••${identifier.slice(-4)}`;
}

export const newInvitationToken = (): string => randomBytes(32).toString('base64url');

export const hashInvitationToken = (token: string): string => createHash('sha256').update(token).digest('hex');

export const newTeamCode = (): string =>
  Array.from({ length: JOIN_CODE_LENGTH }, () => JOIN_CODE_ALPHABET[randomInt(JOIN_CODE_ALPHABET.length)]).join('');

export const normalizeTeamCode = (raw: string): string => (raw ?? '').toUpperCase().replace(/[^A-Z0-9]/g, '');

export function effectiveInvitationStatus(invitation: {
  status: PlatformInvitationStatus;
  expiresAt: Date;
}): PlatformInvitationStatus {
  return invitation.status === PlatformInvitationStatus.PENDING && invitation.expiresAt.getTime() <= Date.now()
    ? PlatformInvitationStatus.EXPIRED
    : invitation.status;
}
