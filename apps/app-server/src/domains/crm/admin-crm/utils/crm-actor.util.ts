import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { Types } from 'mongoose';
import { AdminScope, CrmErrorCode } from '@academyos/enums';

export interface CrmActor {
  id: Types.ObjectId;
  all: boolean;
  team: boolean;
  assign: boolean;
  billing: boolean;
}

export function toCrmActor(userId: string, admin: { isSuperAdmin: boolean; scopes: readonly string[] }): CrmActor {
  const has = (scope: AdminScope) => admin.isSuperAdmin || admin.scopes.includes(scope);
  const team = has(AdminScope.CRM_TEAM);
  const assign = has(AdminScope.CRM_ASSIGN);
  return { id: new Types.ObjectId(userId), all: team || assign, team, assign, billing: has(AdminScope.BILLING_READ) };
}

export function contactScope(actor: CrmActor): Record<string, unknown> {
  return actor.all ? {} : { $or: [{ owner: actor.id }, { owner: null }] };
}

export const contactNotFound = () => new NotFoundException({ code: CrmErrorCode.CONTACT_NOT_FOUND, message: 'العميل غير موجود' });

export function assertCanWrite(actor: CrmActor, owner: Types.ObjectId | null): void {
  if (actor.team || !owner || owner.equals(actor.id)) return;
  throw new ForbiddenException('هذا العميل مسند إلى زميل آخر');
}
