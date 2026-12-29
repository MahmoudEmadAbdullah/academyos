import { GUARDIAN_TEMPLATE_BODIES } from 'src/shared/constants';
import { monthlyTemplateParams, resultTemplateParams } from './guardian-copy.util';
import { canSendFrom, generateWhatsappPin, initialTemplates, optOutScope, templateStatusOf } from './whatsapp-connection.util';
import {
  GuardianMessageKind,
  WhatsappConnectionStatus,
  WhatsappTemplateStatus,
} from '@academyos/enums';

const variables = (body: string) => [...body.matchAll(/\{\{(\d+)\}\}/g)].map((match) => Number(match[1]));

describe('canSendFrom', () => {
  const approved = [{ kind: GuardianMessageKind.EXAM_RESULT, language: 'ar', status: WhatsappTemplateStatus.APPROVED }];

  it('الربط سليم والقالب بلغته معتمد', () => {
    expect(canSendFrom({ status: WhatsappConnectionStatus.CONNECTED, templates: approved }, GuardianMessageKind.EXAM_RESULT, 'ar')).toBe(true);
  });

  it('ربط مقطوع = لأ حتى لو القالب معتمد', () => {
    expect(canSendFrom({ status: WhatsappConnectionStatus.BROKEN, templates: approved }, GuardianMessageKind.EXAM_RESULT, 'ar')).toBe(false);
  });

  it('لغة أو نوع تاني = لأ', () => {
    const connection = { status: WhatsappConnectionStatus.CONNECTED, templates: approved };
    expect(canSendFrom(connection, GuardianMessageKind.EXAM_RESULT, 'en')).toBe(false);
    expect(canSendFrom(connection, GuardianMessageKind.MONTHLY, 'ar')).toBe(false);
  });

  it('مستني الاعتماد = لأ', () => {
    const templates = [{ ...approved[0], status: WhatsappTemplateStatus.PENDING }];
    expect(canSendFrom({ status: WhatsappConnectionStatus.CONNECTED, templates }, GuardianMessageKind.EXAM_RESULT, 'ar')).toBe(false);
  });
});

describe('optOutScope', () => {
  it('رقم مدرّس = منصّته بس، حتى لو الرقم نفسه رقمنا', () => {
    expect(optOutScope('platform-a', false)).toEqual({ platform: 'platform-a' });
    expect(optOutScope('platform-a', true)).toEqual({ platform: 'platform-a' });
  });

  it('رقم أكاديمي أو إس = كل المنصّات', () => {
    expect(optOutScope(null, true)).toEqual({ platform: null });
  });

  it('رقم مش معروف مايوقفش حد', () => {
    expect(optOutScope(null, false)).toBeNull();
  });
});

describe('القوالب', () => {
  it('كل نوع بكل لغة، ومفيش حاجة معتمدة في الأول', () => {
    const rows = initialTemplates();
    expect(rows).toHaveLength(Object.values(GuardianMessageKind).length * 2);
    expect(rows.every((row) => row.status === WhatsappTemplateStatus.PENDING && !row.submitted)).toBe(true);
  });

  it('حالة Meta', () => {
    expect(templateStatusOf('APPROVED')).toBe(WhatsappTemplateStatus.APPROVED);
    expect(templateStatusOf('REJECTED')).toBe(WhatsappTemplateStatus.REJECTED);
    expect(templateStatusOf('PAUSED')).toBe(WhatsappTemplateStatus.PENDING);
  });

  it.each(Object.values(GuardianMessageKind))('%s: المتغيّرات بالتسلسل من غير تكرار، والمثال بنفس العدد', (kind) => {
    for (const template of Object.values(GUARDIAN_TEMPLATE_BODIES[kind])) {
      const found = variables(template.body);
      expect(found).toEqual(found.map((_, index) => index + 1));
      expect(template.example).toHaveLength(found.length);
    }
  });

  it('عدد متغيّرات الإرسال = عدد متغيّرات القالب', () => {
    const result = resultTemplateParams({ student: 'س', exam: 'ا', platform: 'م', score: 1, maxScore: 2, contact: 'ت' } as never, 'ar');
    const monthly = monthlyTemplateParams({ student: 'س', platform: 'م', month: 'ش', exams: 1, average: 50, practiceDays: 2, contact: 'ت' } as never, 'ar');
    expect(result).toHaveLength(variables(GUARDIAN_TEMPLATE_BODIES[GuardianMessageKind.EXAM_RESULT].ar.body).length);
    expect(monthly).toHaveLength(variables(GUARDIAN_TEMPLATE_BODIES[GuardianMessageKind.MONTHLY].ar.body).length);
  });
});

it('رمز التحقّق ٦ أرقام', () => {
  for (let index = 0; index < 50; index += 1) expect(generateWhatsappPin()).toMatch(/^\d{6}$/);
});
