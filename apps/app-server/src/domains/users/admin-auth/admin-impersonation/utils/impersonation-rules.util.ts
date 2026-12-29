import { ForbiddenException } from '@nestjs/common';
import { IMPERSONATION_REASON_MAX, IMPERSONATION_REASON_MIN } from 'src/shared/constants';
import { ImpersonationErrorCode } from '@academyos/enums';

export interface ImpersonationActor {
  userId: string;
  isSuperAdmin: boolean;
}

export interface ImpersonationTarget {
  _id: string;
  blocked: boolean;
  deleted: boolean;
  isAdmin: boolean;
}

const deny = (message: string): never => {
  throw new ForbiddenException({ code: ImpersonationErrorCode.NOT_ALLOWED, message });
};

export function normalizeImpersonationReason(reason: unknown): string {
  const text = typeof reason === 'string' ? reason.replace(/\s+/g, ' ').trim().slice(0, IMPERSONATION_REASON_MAX) : '';
  if (text.length < IMPERSONATION_REASON_MIN) deny('يُرجى كتابة سبب الدخول بوضوح.');
  return text;
}

export function assertCanImpersonate(actor: ImpersonationActor, owner: ImpersonationTarget): void {
  if (actor.userId === owner._id) deny('لا يمكنك الدخول بالنيابة عن حسابك.');
  if (owner.deleted || owner.blocked) deny('حساب مالك المنصّة محظور أو محذوف.');
  if (owner.isAdmin && !actor.isSuperAdmin) deny('مالك هذه المنصّة مشرف في أكاديمي أو إس — الدخول بالنيابة عنه متاح للمشرف العام فقط.');
}
