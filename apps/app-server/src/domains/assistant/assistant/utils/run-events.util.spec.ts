import { ATLAS_RUN_LEASE_SEC } from 'src/shared/constants';
import {
  estimateUsage,
  hasConfirmCard,
  messageStatusOf,
  parseAfter,
  parseIdempotencyKey,
  runState,
  shouldNotifyReply,
} from './run-events.util';
import { AssistantMessageStatus } from '@academyos/enums';

const NOW = 1_800_000_000_000;

describe('runState', () => {
  it('شغّال بنبض قريب = شغّال', () => {
    expect(runState({ state: 'running', heartbeatAt: NOW - 5_000 }, NOW)).toBe(
      'running',
    );
  });

  it('شغّال من غير نبض أكتر من مدّة القفل = مات', () => {
    expect(
      runState(
        { state: 'running', heartbeatAt: NOW - ATLAS_RUN_LEASE_SEC * 1000 - 1 },
        NOW,
      ),
    ).toBe('lost');
  });

  it('الحالة النهائية مابتتأثّرش بالنبض', () => {
    expect(runState({ state: 'done', heartbeatAt: 0 }, NOW)).toBe('done');
    expect(runState({ state: 'stopped', heartbeatAt: 0 }, NOW)).toBe('stopped');
  });
});

describe('messageStatusOf', () => {
  it('كل نهاية ليها حالة رسالة', () => {
    expect(messageStatusOf('done')).toBe(AssistantMessageStatus.COMPLETE);
    expect(messageStatusOf('stopped')).toBe(AssistantMessageStatus.STOPPED);
    expect(messageStatusOf('failed')).toBe(AssistantMessageStatus.FAILED);
    expect(messageStatusOf('lost')).toBe(AssistantMessageStatus.FAILED);
  });
});

describe('parseAfter', () => {
  it('رقم سليم', () => expect(parseAfter('42')).toBe(42));
  it('أي حاجة تانية = من الأوّل', () => {
    for (const raw of [undefined, '', '-3', '4.5', 'abc', '1e9', ['7', '8']]) {
      expect(parseAfter(raw)).toBe(Array.isArray(raw) ? 7 : 0);
    }
  });
});

describe('parseIdempotencyKey', () => {
  it('UUID مقبول', () =>
    expect(parseIdempotencyKey('3f1c9a2e-1b2c-4d5e-8f90-123456789abc')).toBe(
      '3f1c9a2e-1b2c-4d5e-8f90-123456789abc',
    ));
  it('القصير والطويل والغريب بيتجاهلوا', () => {
    expect(parseIdempotencyKey('abc')).toBeNull();
    expect(parseIdempotencyKey('x'.repeat(129))).toBeNull();
    expect(parseIdempotencyKey('key with spaces')).toBeNull();
    expect(parseIdempotencyKey(undefined)).toBeNull();
  });
});

describe('estimateUsage', () => {
  it('حرف لكل ٣ ومن غير سالب', () => {
    expect(estimateUsage(300, 30)).toEqual({
      prompt_tokens: 100,
      completion_tokens: 10,
      total_tokens: 110,
    });
    expect(estimateUsage(-5, 0).total_tokens).toBe(0);
  });
});

describe('hasConfirmCard', () => {
  it('بيلاقي بلوك التأكيد بس', () => {
    expect(hasConfirmCard('تمام\n```action_confirm\n{}\n```')).toBe(true);
    expect(hasConfirmCard('```courses_list\n{}\n```')).toBe(false);
  });
});

describe('shouldNotifyReply', () => {
  it('خلص ومحدّش بيقرا = إشعار', () => {
    expect(shouldNotifyReply('done', 0)).toBe(true);
  });

  it('فيه اتصال بيقرا لحظة النهاية = مفيش إشعار', () => {
    expect(shouldNotifyReply('done', 1)).toBe(false);
  });

  it('اتوقّف بطلبه أو وقع = مفيش إشعار', () => {
    expect(shouldNotifyReply('stopped', 0)).toBe(false);
    expect(shouldNotifyReply('failed', 0)).toBe(false);
  });
});
