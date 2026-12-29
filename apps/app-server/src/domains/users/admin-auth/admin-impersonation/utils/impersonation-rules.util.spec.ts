import { IMPERSONATION_REASON_MAX } from 'src/shared/constants';
import { assertCanImpersonate, normalizeImpersonationReason } from './impersonation-rules.util';

const owner = { _id: 'owner', blocked: false, deleted: false, isAdmin: false };
const support = { userId: 'support', isSuperAdmin: false };

describe('impersonation rules', () => {
  it('مشرف بيدخل بالنيابة عن مالك عادي', () => {
    expect(() => assertCanImpersonate(support, owner)).not.toThrow();
  });

  it('مش عن نفسه', () => {
    expect(() => assertCanImpersonate({ userId: 'owner', isSuperAdmin: true }, owner)).toThrow();
  });

  it('مش عن محظور ولا محذوف — حتى للخارق', () => {
    expect(() => assertCanImpersonate({ userId: 'root', isSuperAdmin: true }, { ...owner, blocked: true })).toThrow();
    expect(() => assertCanImpersonate(support, { ...owner, deleted: true })).toThrow();
  });

  it('مالك مشرف: للخارق بس', () => {
    expect(() => assertCanImpersonate(support, { ...owner, isAdmin: true })).toThrow();
    expect(() => assertCanImpersonate({ userId: 'root', isSuperAdmin: true }, { ...owner, isAdmin: true })).not.toThrow();
  });

  it('السبب مطلوب وبيتنضّف ويتقصّ', () => {
    expect(() => normalizeImpersonationReason('  ')).toThrow();
    expect(() => normalizeImpersonationReason('abc')).toThrow();
    expect(() => normalizeImpersonationReason(null)).toThrow();
    expect(normalizeImpersonationReason('  تذكرة   دعم\n رقم 12 ')).toBe('تذكرة دعم رقم 12');
    expect(normalizeImpersonationReason('x'.repeat(1000))).toHaveLength(IMPERSONATION_REASON_MAX);
  });
});
