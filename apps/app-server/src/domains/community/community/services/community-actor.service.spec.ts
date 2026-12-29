import { ForbiddenException } from '@nestjs/common';
import { CommunityActorService } from './community-actor.service';

describe('CommunityActorService.assertSubscription', () => {
  const service = new CommunityActorService(null as never, null as never);
  const actor = (subscriptionActive: boolean) => ({ access: { level: 'write' as const, staff: false, joinedAt: null, subscriptionActive } });

  it('اشتراك شغّال (مدفوع أو تجربة) = يتفاعل في أي قسم', () => {
    expect(() => service.assertSubscription(actor(true), false)).not.toThrow();
  });

  it('اشتراك خلص = مرفوض بكوده', () => {
    try {
      service.assertSubscription(actor(false), false);
      fail('كان المفروض يترفض');
    } catch (error) {
      expect(error).toBeInstanceOf(ForbiddenException);
      expect((error as ForbiddenException).getResponse()).toMatchObject({ code: 'COMMUNITY_SUBSCRIPTION_REQUIRED' });
    }
  });

  it('اشتراك خلص في قسم مفتوح للكل = مسموح', () => {
    expect(() => service.assertSubscription(actor(false), true)).not.toThrow();
  });
});
