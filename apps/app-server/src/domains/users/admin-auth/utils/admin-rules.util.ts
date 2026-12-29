import { ForbiddenException } from '@nestjs/common';
import { AdminScope } from '@academyos/enums';

export interface AdminActor {
  userId: string;
  roleId: string;
  isSuperAdmin: boolean;
  scopes: AdminScope[];
}

export interface RoleLike {
  id: string;
  isSuperAdmin: boolean;
  scopes: AdminScope[];
}

const deny = (message: string) => new ForbiddenException({ code: 'ADMIN_RULE_VIOLATION', message });

export function assertCanGrant(actor: AdminActor, role: Pick<RoleLike, 'isSuperAdmin' | 'scopes'>): void {
  if (actor.isSuperAdmin) return;
  if (role.isSuperAdmin) throw deny('دور SUPER_ADMIN لا يمنحه أو يزيله إلا مشرف يحمله.');

  const held = new Set(actor.scopes);
  const missing = role.scopes.filter((scope) => !held.has(scope));
  if (missing.length) throw deny(`لا يمكنك منح أو تعديل صلاحيات لا تملكها: ${missing.join('، ')}`);
}

export function assertNotSelf(actor: AdminActor, targetUserId: string): void {
  if (String(actor.userId) === String(targetUserId)) throw deny('لا يمكنك تغيير دورك الإداري بنفسك.');
}

export function assertNotOwnRole(actor: AdminActor, roleId: string): void {
  if (String(actor.roleId) === String(roleId)) throw deny('لا يمكنك تعديل الدور الذي تحمله أو حذفه.');
}

export function assertCanAssign(actor: AdminActor, targetUserId: string, next: RoleLike, current: RoleLike | null): void {
  assertNotSelf(actor, targetUserId);
  assertCanGrant(actor, next);
  if (current) assertCanGrant(actor, current);
}

export function assertCanRevoke(actor: AdminActor, targetUserId: string, current: RoleLike): void {
  assertNotSelf(actor, targetUserId);
  assertCanGrant(actor, current);
}

export function assertCanEditRole(actor: AdminActor, role: RoleLike, nextScopes: AdminScope[] = role.scopes): void {
  assertNotOwnRole(actor, role.id);
  assertCanGrant(actor, role);
  assertCanGrant(actor, { isSuperAdmin: false, scopes: nextScopes });
}

export function withImpliedReads(scopes: AdminScope[]): AdminScope[] {
  const known = new Set<string>(Object.values(AdminScope));
  const result = new Set<AdminScope>(scopes);
  for (const scope of scopes) {
    if (scope.endsWith('.read') || !scope.includes('.')) continue;
    const read = `${scope.slice(0, scope.lastIndexOf('.'))}.read`;
    if (known.has(read)) result.add(read as AdminScope);
  }
  return [...result];
}
