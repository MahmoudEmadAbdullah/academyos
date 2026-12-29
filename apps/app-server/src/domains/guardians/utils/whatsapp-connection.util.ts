import { randomInt } from 'node:crypto';
import {
  GuardianMessageKind,
  WhatsappConnectionStatus,
  WhatsappTemplateStatus,
} from '@academyos/enums';

type TemplateRow = { kind: GuardianMessageKind; language: string; status: WhatsappTemplateStatus; rejectedReason: string | null; submitted: boolean };

export function initialTemplates(): TemplateRow[] {
  return Object.values(GuardianMessageKind).flatMap((kind) =>
    (['ar', 'en'] as const).map((language) => ({
      kind,
      language,
      status: WhatsappTemplateStatus.PENDING,
      rejectedReason: null,
      submitted: false,
    })),
  );
}

export function templateStatusOf(status: string): WhatsappTemplateStatus {
  if (status === 'APPROVED') return WhatsappTemplateStatus.APPROVED;
  if (status === 'REJECTED') return WhatsappTemplateStatus.REJECTED;
  return WhatsappTemplateStatus.PENDING;
}

export function canSendFrom(
  connection: { status: WhatsappConnectionStatus; templates: Pick<TemplateRow, 'kind' | 'language' | 'status'>[] },
  kind: GuardianMessageKind,
  language: string,
): boolean {
  return (
    connection.status === WhatsappConnectionStatus.CONNECTED &&
    connection.templates.some((row) => row.kind === kind && row.language === language && row.status === WhatsappTemplateStatus.APPROVED)
  );
}

export function optOutScope<T>(connectedPlatform: T | null, ownNumber: boolean): { platform: T | null } | null {
  if (connectedPlatform) return { platform: connectedPlatform };
  return ownNumber ? { platform: null } : null;
}

export const generateWhatsappPin = (): string => String(randomInt(0, 1_000_000)).padStart(6, '0');
