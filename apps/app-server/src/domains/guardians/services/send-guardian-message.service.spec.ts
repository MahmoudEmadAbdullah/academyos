import { Types } from 'mongoose';
import { SendGuardianMessageService } from './send-guardian-message.service';
import { GuardianChannel, GuardianMessageKind, GuardianMessageStatus } from '@academyos/enums';

const SENDER = { phoneNumberId: '111', token: 'teacher-token' };

beforeAll(() => {
  process.env.GUARDIAN_LINK_SECRET = 'test-secret';
});

function setUp(options: { own?: boolean; ours?: boolean; quota?: boolean; failOwn?: boolean; failOurs?: boolean; email?: string | null }) {
  const { own = false, ours = false, quota = true, failOwn = false, failOurs = false, email = 'p@example.com' } = options;
  const updateOne = jest.fn().mockResolvedValue({});
  const sendTemplate = jest.fn(async (_input: { name: string }, sender?: unknown) => {
    if (sender ? failOwn : failOurs) throw new Error('meta down');
    return { id: sender ? 'from-teacher' : 'from-academyos' };
  });
  const consumeQuota = jest.fn(async () => {
    if (!quota) throw new (jest.requireActual('@nestjs/common').BadRequestException)('quota');
  });
  const toEmail = jest.fn().mockResolvedValue(undefined);
  const service = new SendGuardianMessageService(
    { create: jest.fn().mockResolvedValue({ _id: 'row' }), updateOne } as never,
    { configured: () => ours, sendTemplate } as never,
    { toEmail } as never,
    { consumeQuota } as never,
    { sender: async () => (own ? SENDER : null) } as never,
  );
  const send = () =>
    service.execute({
      platform: new Types.ObjectId(),
      account: { _id: new Types.ObjectId(), guardian: { phone: '+201001112233', email, consentAt: new Date(), optOutAt: null } } as never,
      kind: GuardianMessageKind.EXAM_RESULT,
      dedupeKey: 'k',
      locale: 'ar',
      copy: () => ({ subject: 's', title: 't', lines: [] }),
      templateParams: ['a'],
    });
  const saved = () => updateOne.mock.calls[0][1].$set;
  return { send, saved, sendTemplate, consumeQuota, toEmail };
}

describe('SendGuardianMessageService — ترتيب القنوات', () => {
  it('رقم المدرّس أول، ومن غير حصّة: Meta بتحاسبه هو', async () => {
    const t = setUp({ own: true, ours: true });
    await t.send();
    expect(t.sendTemplate).toHaveBeenCalledTimes(1);
    expect(t.sendTemplate.mock.calls[0][1]).toBe(SENDER);
    expect(t.consumeQuota).not.toHaveBeenCalled();
    expect(t.saved()).toMatchObject({ channel: GuardianChannel.WHATSAPP, providerId: 'from-teacher' });
  });

  it('من غير ربط: رقم أكاديمي أو إس بالحصّة', async () => {
    const t = setUp({ ours: true });
    await t.send();
    expect(t.consumeQuota).toHaveBeenCalledTimes(1);
    expect(t.saved().providerId).toBe('from-academyos');
  });

  it('رقم المدرّس وقع: نفس الرسالة من رقمنا في نفس التنفيذ', async () => {
    const t = setUp({ own: true, ours: true, failOwn: true });
    await t.send();
    expect(t.sendTemplate).toHaveBeenCalledTimes(2);
    expect(t.saved().providerId).toBe('from-academyos');
  });

  it('رقم المدرّس وقع ومفيش حصّة: البريد', async () => {
    const t = setUp({ own: true, ours: true, failOwn: true, quota: false });
    await t.send();
    expect(t.toEmail).toHaveBeenCalledTimes(1);
    expect(t.saved().channel).toBe(GuardianChannel.EMAIL);
  });

  it('الكل وقع ومفيش بريد: فشل مسجّل بسببه', async () => {
    const t = setUp({ own: true, ours: true, failOwn: true, failOurs: true, email: null });
    await expect(t.send()).resolves.toBe(GuardianMessageStatus.FAILED);
    expect(t.saved().error).toBe('meta down');
  });

  it('مفيش واتساب ومفيش بريد: اتخطّت', async () => {
    const t = setUp({ email: null });
    await expect(t.send()).resolves.toBe(GuardianMessageStatus.SKIPPED);
  });
});
