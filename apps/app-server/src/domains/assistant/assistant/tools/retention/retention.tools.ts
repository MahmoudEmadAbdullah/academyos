import { NUDGE_BATCH_MAX } from 'src/shared/constants';
import type { ToolContext, ToolDefinition } from '../../shared/tool.types';
import { toolError, toolFailure } from '../../shared/tool-error';
import { PAGE_PARAMS, pageOf, text, toMajor } from '../tool.helpers';
import { PlatformAction, RiskReason } from '@academyos/enums';

const REASONS = Object.values(RiskReason);

const REASON_PARAM = {
  type: 'string',
  enum: REASONS,
  description:
    'inactive = وقفوا (أسبوع أو أكتر من غير نشاط) · never_started = معاهم وصول ومافتحوش ولا درس · expiring = اشتراكهم بيخلص خلال ٧ أيام',
} as const;

const reasonOf = (value: unknown): RiskReason | null =>
  REASONS.includes(value as RiskReason) ? (value as RiskReason) : null;

async function atRiskIds(ctx: ToolContext, reason: RiskReason | null): Promise<{ ids: string[]; total: number }> {
  const ids: string[] = [];
  let total = 0;
  for (let page = 1; ids.length < NUDGE_BATCH_MAX; page++) {
    const result = await ctx.services.findAtRiskStudents.execute(ctx.platformId, { reason, page, limit: 50 });
    total = result.pagination.totalItems;
    ids.push(...result.students.map((student) => student.platformAccount));
    if (!result.pagination.hasNext) break;
  }
  return { ids: ids.slice(0, NUDGE_BATCH_MAX), total };
}

export const listAtRiskStudentsTool: ToolDefinition = {
  requiredActions: [PlatformAction.PLATFORM_STUDENTS_READ],
  schema: {
    type: 'function',
    function: {
      name: 'listAtRiskStudents',
      description:
        'متابعة الطلاب / طلاب في خطر / مين محتاج أكلّمه: طلاب معاهم وصول ووقفوا عن المذاكرة، أو مابدأوش، أو اشتراكهم بيخلص قريب. بيرجّع ملخّصًا بالأعداد لكل فئة وقايمة بالأسماء. استخدمها لـ«مين مادخلش الأسبوع ده»، «مين وقف»، «مين اشتراكه هيخلص»، «مين مابدأش»، وقبل أي تذكير عشان تعرف العدد.',
      parameters: {
        type: 'object',
        properties: { reason: REASON_PARAM, ...PAGE_PARAMS },
        additionalProperties: false,
      },
    },
  },
  handler: async (args, ctx) => {
    try {
      const result = await ctx.services.findAtRiskStudents.execute(ctx.platformId, {
        reason: reasonOf(args.reason),
        ...pageOf(args),
      });
      return {
        summary: result.summary,
        students: result.students.map((student) => ({
          id: student.platformAccount,
          name: student.contact.name,
          email: student.contact.email,
          phone: student.contact.phone,
          reasons: student.reasons,
          level: student.level,
          daysInactive: student.daysInactive,
          daysLeft: student.daysLeft,
          progressPercent: student.progressPercent,
          remindedAt: student.lastNudgeAt,
        })),
        pagination: result.pagination,
      };
    } catch (error) {
      return toolFailure('list_at_risk_failed', error);
    }
  },
};

export const remindAtRiskStudentsTool: ToolDefinition = {
  write: true,
  page: '/students/at-risk',
  requiredActions: [PlatformAction.PLATFORM_STUDENTS_WRITE],
  schema: {
    type: 'function',
    function: {
      name: 'remindAtRiskStudents',
      description:
        'ذكّر الطلاب / ابعت تذكير: بريد تذكير للطلاب اللي محتاجين متابعة — لفئة كاملة (reason) أو لطلاب بعينهم (studentIds من listAtRiskStudents). «ذكّر اللي مادخلوش الأسبوع ده» = reason: inactive. النص ثابت وبيتختار من سبب كل طالب، ومابيتبعتش لنفس الطالب أكتر من مرّة كل ٣ أيام. اللي مسجّل بالتليفون بس مابيوصلوش بريد. نادِ listAtRiskStudents الأول عشان تقول العدد في كارت التأكيد. كتابة: محتاجة تأكيد.',
      parameters: {
        type: 'object',
        properties: {
          reason: REASON_PARAM,
          studentIds: {
            type: 'array',
            items: { type: 'string' },
            maxItems: NUDGE_BATCH_MAX,
            description: 'طلاب بعينهم — لو موجودة بتتقدّم على reason',
          },
        },
        additionalProperties: false,
      },
    },
  },
  handler: async (args, ctx) => {
    try {
      const picked = Array.isArray(args.studentIds)
        ? args.studentIds.map(text).filter((value): value is string => Boolean(value))
        : [];

      const { ids, total } = picked.length
        ? { ids: picked.slice(0, NUDGE_BATCH_MAX), total: picked.length }
        : await atRiskIds(ctx, reasonOf(args.reason));

      if (!ids.length) return toolError('nobody_to_remind', 'مفيش طلاب في الفئة دي محتاجين تذكير دلوقتي');

      const outcome = await ctx.services.sendStudentNudges.inactive(ctx.platformId, ids, ctx.userId);
      return {
        targeted: ids.length,
        remaining: Math.max(0, total - ids.length),
        sent: outcome.sent,
        skippedRecentlyReminded: outcome.recent,
        skippedNoEmail: outcome.noEmail,
      };
    } catch (error) {
      return toolFailure('remind_students_failed', error);
    }
  },
};

export const listAbandonedCheckoutsTool: ToolDefinition = {
  requiredActions: [PlatformAction.PLATFORM_PAYMENTS_READ],
  schema: {
    type: 'function',
    function: {
      name: 'listAbandonedCheckouts',
      description:
        'طلبات لم تكتمل / كادوا يشترون / سلّة متروكة: طلاب عملوا طلبًا وماتدفعش (آخر ٣٠ يومًا، بعد ساعة من الطلب). بيرجّع إجمالي المبلغ المنتظر، وكام طلب اتدفع بعد تذكير، وهل التذكير التلقائي شغّال، والقايمة. استخدمها لـ«مين بدأ يشتري وماكمّلش»، «فلوس مستنية»، وقبل تذكير الطلبات.',
      parameters: { type: 'object', properties: {}, additionalProperties: false },
    },
  },
  handler: async (_args, ctx) => {
    try {
      const [result, settings] = await Promise.all([
        ctx.services.findAbandonedCheckouts.execute(ctx.platformId),
        ctx.services.retentionSettings.execute(ctx.platformId),
      ]);
      return {
        summary: {
          count: result.summary.count,
          amount: toMajor(result.summary.amountMinor),
          paidAfterReminderCount: result.summary.recoveredCount,
          paidAfterReminderAmount: toMajor(result.summary.recoveredMinor),
          currency: result.summary.currency ?? ctx.currency,
        },
        autoRemind: settings.checkoutAutoRemind,
        checkouts: result.checkouts.slice(0, 25).map((row) => ({
          id: row.order,
          code: row.code,
          name: row.contact.name,
          email: row.contact.email,
          phone: row.contact.phone,
          title: row.title,
          amount: toMajor(row.amountMinor),
          currency: row.currency,
          createdAt: row.createdAt,
          expired: row.expired,
          remindedAt: row.lastNudgeAt,
        })),
        pagination: { totalItems: result.checkouts.length },
      };
    } catch (error) {
      return toolFailure('list_abandoned_failed', error);
    }
  },
};

export const remindAbandonedCheckoutsTool: ToolDefinition = {
  write: true,
  page: '/payments/recovery',
  requiredActions: [PlatformAction.PLATFORM_PAYMENTS_REVIEW],
  schema: {
    type: 'function',
    function: {
      name: 'remindAbandonedCheckouts',
      description:
        'ذكّر أصحاب الطلبات اللي ماكملتش: بريد «طلبك في انتظار الإتمام» برابط إتمام الطلب. من غير orderIds بيبعت لكل اللي في القايمة (لحد ١٠٠)؛ بـorderIds لطلبات بعينها من listAbandonedCheckouts. طالب بأكتر من طلب بياخد بريدًا واحدًا، ومابيتكرّرش لنفس الطالب قبل ٣ أيام. نادِ listAbandonedCheckouts الأول عشان تقول العدد والمبلغ في كارت التأكيد. كتابة: محتاجة تأكيد.',
      parameters: {
        type: 'object',
        properties: {
          orderIds: {
            type: 'array',
            items: { type: 'string' },
            maxItems: NUDGE_BATCH_MAX,
            description: 'id الطلبات (مش الكود) من listAbandonedCheckouts',
          },
        },
        additionalProperties: false,
      },
    },
  },
  handler: async (args, ctx) => {
    try {
      const picked = Array.isArray(args.orderIds)
        ? args.orderIds.map(text).filter((value): value is string => Boolean(value))
        : [];

      const ids = picked.length
        ? picked
        : (await ctx.services.findAbandonedCheckouts.execute(ctx.platformId)).checkouts.map((row) => row.order);

      if (!ids.length) return toolError('nothing_to_remind', 'مفيش طلبات ماكملتش دلوقتي');

      const targets = ids.slice(0, NUDGE_BATCH_MAX);
      const outcome = await ctx.services.sendStudentNudges.checkout(ctx.platformId, targets, ctx.userId);
      return {
        targeted: targets.length,
        sent: outcome.sent,
        skippedRecentlyReminded: outcome.recent,
        skippedNoEmail: outcome.noEmail,
      };
    } catch (error) {
      return toolFailure('remind_checkouts_failed', error);
    }
  },
};

export const setCheckoutAutoRemindTool: ToolDefinition = {
  write: true,
  page: '/payments/recovery',
  requiredActions: [PlatformAction.PLATFORM_PAYMENTS_REVIEW],
  schema: {
    type: 'function',
    function: {
      name: 'setCheckoutAutoRemind',
      description:
        'شغّل / وقّف التذكير التلقائي للطلبات اللي ماكملتش: لمّا يبقى شغّال، كل طلب مااتدفعش بياخد صاحبه بريدًا واحدًا بعد ساعة تلقائيًّا. كتابة: محتاجة تأكيد.',
      parameters: {
        type: 'object',
        properties: { enabled: { type: 'boolean', description: 'true = تشغيل، false = إيقاف' } },
        required: ['enabled'],
        additionalProperties: false,
      },
    },
  },
  handler: async (args, ctx) => {
    if (typeof args.enabled !== 'boolean') return toolError('invalid_enabled', 'لازم true أو false');
    try {
      const settings = await ctx.services.retentionSettings.save(ctx.platformId, { checkoutAutoRemind: args.enabled });
      return { autoRemind: settings.checkoutAutoRemind };
    } catch (error) {
      return toolFailure('set_auto_remind_failed', error);
    }
  },
};
