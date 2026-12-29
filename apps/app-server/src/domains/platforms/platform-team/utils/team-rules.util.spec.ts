import {
  TeamActor,
  assertCanGrant,
  effectiveInvitationStatus,
  hashInvitationToken,
  maskIdentifier,
  newInvitationToken,
  normalizeIdentifier,
} from './team-rules.util';
import { InvitationChannel, PlatformAction, PlatformInvitationStatus } from '@academyos/enums';

const actor = (actions: PlatformAction[], isOwner = false): TeamActor => ({ userId: 'u', roleId: 'r', isOwner, actions });

describe('assertCanGrant', () => {
  const mine = [PlatformAction.PLATFORM_MEMBERS_WRITE, PlatformAction.PLATFORM_COURSES_READ];

  it('اللي عنده الأفعال يمنحها', () => {
    expect(() => assertCanGrant(actor(mine), [PlatformAction.PLATFORM_COURSES_READ])).not.toThrow();
    expect(() => assertCanGrant(actor(mine), [])).not.toThrow();
  });

  it('فعل واحد مش عنده ← مرفوض كله', () => {
    expect(() =>
      assertCanGrant(actor(mine), [PlatformAction.PLATFORM_COURSES_READ, PlatformAction.PLATFORM_PAYMENTS_WRITE]),
    ).toThrow();
  });

  it('المالك يمنح أي حاجة', () => {
    expect(() => assertCanGrant(actor([], true), Object.values(PlatformAction))).not.toThrow();
  });
});

describe('normalizeIdentifier', () => {
  it.each([
    ['  Teacher@Example.COM ', InvitationChannel.EMAIL, 'teacher@example.com'],
    ['+20 101 234 5678', InvitationChannel.PHONE, '+201012345678'],
    ['00201012345678', InvitationChannel.PHONE, '+201012345678'],
    ['01012345678', InvitationChannel.PHONE, '+201012345678'],
    ['+966 50 123 4567', InvitationChannel.PHONE, '+966501234567'],
  ])('%s', (raw, channel, identifier) => {
    expect(normalizeIdentifier(raw)).toEqual({ channel, identifier });
  });

  it.each(['', 'not-an-email@', 'a@b', '12345', '0501234567', '+20123'])('«%s» ← مرفوض', (raw) => {
    expect(() => normalizeIdentifier(raw)).toThrow();
  });
});

describe('الرمز والحالة والإخفاء', () => {
  it('الرمز عشوائي وتجزئته ثابتة', () => {
    const token = newInvitationToken();
    expect(token).not.toBe(newInvitationToken());
    expect(token.length).toBeGreaterThanOrEqual(40);
    expect(hashInvitationToken(token)).toBe(hashInvitationToken(token));
    expect(hashInvitationToken(token)).not.toContain(token);
  });

  it('المعلّقة اللي عدّى ميعادها منتهية، وغير المعلّقة على حالها', () => {
    const past = new Date(Date.now() - 1000);
    const future = new Date(Date.now() + 60_000);
    expect(effectiveInvitationStatus({ status: PlatformInvitationStatus.PENDING, expiresAt: past })).toBe(PlatformInvitationStatus.EXPIRED);
    expect(effectiveInvitationStatus({ status: PlatformInvitationStatus.PENDING, expiresAt: future })).toBe(PlatformInvitationStatus.PENDING);
    expect(effectiveInvitationStatus({ status: PlatformInvitationStatus.ACCEPTED, expiresAt: past })).toBe(PlatformInvitationStatus.ACCEPTED);
  });

  it('الإخفاء مابيكشفش المعرّف', () => {
    expect(maskIdentifier(InvitationChannel.EMAIL, 'mahmoud@gmail.com')).toBe('m***@gmail.com');
    expect(maskIdentifier(InvitationChannel.PHONE, '+201012345678')).toBe('+20•••••5678');
  });
});
