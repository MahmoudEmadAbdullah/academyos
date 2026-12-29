import { EventActorType, EventRecordType } from '@academyos/enums';

export interface EventMessage {
  recordType: EventRecordType;
  type: string;
  version: number;
  platform: string | null;
  entity: { kind: string; id: string } | null;
  actor: { kind: EventActorType; id: string | null } | null;
  visitor: string | null;
  session: string | null;
  context: Record<string, unknown> | null;
  payload: Record<string, unknown> | null;
  occurredAt: string;
  dedupeKey: string | null;
  countKey?: string | null;
}
