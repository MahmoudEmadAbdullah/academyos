import { ForbiddenException } from '@nestjs/common';
import {
  AdminActor,
  RoleLike,
  assertCanAssign,
  assertCanEditRole,
  assertCanGrant,
  assertCanRevoke,
  withImpliedReads,
} from './admin-rules.util';
import { AdminScope } from '@academyos/enums';

const S = AdminScope;
const actor = (scopes: AdminScope[], over: Partial<AdminActor> = {}): AdminActor => ({
  userId: 'u-actor',
  roleId: 'r-actor',
  isSuperAdmin: false,
  scopes,
  ...over,
});
const role = (scopes: AdminScope[], over: Partial<RoleLike> = {}): RoleLike => ({ id: 'r-x', isSuperAdmin: false, scopes, ...over });
const SUPER = role([], { id: 'r-super', isSuperAdmin: true });
const superActor = actor(Object.values(S), { isSuperAdmin: true, roleId: 'r-super' });
const manager = actor([S.ADMIN_MANAGEMENT_READ, S.ADMIN_MANAGEMENT_WRITE, S.BILLING_READ]);

const refuses = (run: () => void) => expect(run).toThrow(ForbiddenException);
const allows = (run: () => void) => expect(run).not.toThrow();

describe('admin rules', () => {
  describe('لا تمنح ما لا تملك', () => {
    it('مدير أدوار مايعملش دورًا بصلاحية مش معاه', () => refuses(() => assertCanGrant(manager, role([S.BILLING_WRITE]))));
    it('ويمنح اللي معاه', () => allows(() => assertCanGrant(manager, role([S.BILLING_READ]))));
    it('الخارق مايمنحوش غير خارق', () => refuses(() => assertCanGrant(manager, SUPER)));
    it('الخارق يمنح أي حاجة', () => allows(() => assertCanGrant(superActor, role(Object.values(S)))));
    it('دور بلا صلاحيات يتمنح من أي مدير', () => allows(() => assertCanGrant(manager, role([]))));
  });

  describe('الإسناد', () => {
    it('محدّش يسند لنفسه — حتى الخارق', () => {
      refuses(() => assertCanAssign(manager, 'u-actor', role([S.BILLING_READ]), null));
      refuses(() => assertCanAssign(superActor, 'u-actor', role([]), SUPER));
    });
    it('مايسندش الخارق لغيره وهو مش خارق', () => refuses(() => assertCanAssign(manager, 'u-2', SUPER, null)));
    it('مايغيّرش دور مشرف أقوى منه', () =>
      refuses(() => assertCanAssign(manager, 'u-2', role([S.BILLING_READ]), role([S.BILLING_WRITE]))));
    it('مايمسّش خارقًا', () => refuses(() => assertCanAssign(manager, 'u-2', role([]), SUPER)));
    it('يسند دورًا يغطّيه لمستخدم جديد', () => allows(() => assertCanAssign(manager, 'u-2', role([S.BILLING_READ]), null)));
  });

  describe('الإزالة', () => {
    it('مايشيلش دوره هو', () => refuses(() => assertCanRevoke(manager, 'u-actor', role([]))));
    it('مايشيلش دورًا أقوى منه', () => refuses(() => assertCanRevoke(manager, 'u-2', role([S.THEMES_WRITE]))));
    it('يشيل دورًا يغطّيه', () => allows(() => assertCanRevoke(manager, 'u-2', role([S.BILLING_READ]))));
  });

  describe('تعديل دور', () => {
    it('مايعدّلش الدور اللي شايله', () => refuses(() => assertCanEditRole(manager, role([S.BILLING_READ], { id: 'r-actor' }))));
    it('مايضيفش صلاحية مش معاه', () =>
      refuses(() => assertCanEditRole(manager, role([S.BILLING_READ]), [S.BILLING_READ, S.PLATFORMS_WRITE])));
    it('مايلمسش دورًا فيه صلاحية مش معاه — حتى لو هيشيلها', () =>
      refuses(() => assertCanEditRole(manager, role([S.PLATFORMS_WRITE]), [])));
    it('يعدّل دورًا جوّه صلاحياته', () => allows(() => assertCanEditRole(manager, role([S.BILLING_READ]), [])));
  });

  describe('القراءة مع الكتابة', () => {
    it('الكتابة بتجيب قراءتها', () =>
      expect(withImpliedReads([S.BILLING_WRITE]).sort()).toEqual([S.BILLING_READ, S.BILLING_WRITE].sort()));
    it('من غير تكرار ولا تغيير للباقي', () =>
      expect(withImpliedReads([S.BILLING_READ, S.BILLING_WRITE, S.USERS_READ]).sort()).toEqual(
        [S.BILLING_READ, S.BILLING_WRITE, S.USERS_READ].sort(),
      ));
  });
});
