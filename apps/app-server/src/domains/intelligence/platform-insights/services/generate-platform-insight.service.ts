import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { INSIGHT_COOLDOWN_MS, INSIGHT_MAX_ITEMS } from 'src/shared/constants';
import { AiProviderType, AiService } from 'src/infra/ai';
import { GetPlatformAnalyticsPeriodService } from 'src/domains/events/events/services';
import { FindPlatformByIdService } from 'src/domains/platforms/platforms/services';
import { GetPlatformHealthService } from '../../platform-health/services';
import { PlatformInsight, PlatformInsightDocument } from '../schemas/platform-insight.schema';
import { LocalizedText } from '../utils/localized-text.util';
import { ScorePlatformService } from './score-platform.service';
import { INSIGHT_ACTIONS } from '@academyos/constants';
import {
  AnalyticsPeriod,
  BusinessEvents,
  InsightSeverity,
  InsightSource,
  StorefrontEvents,
} from '@academyos/enums';

export interface GeneratedInsight {
  insight: PlatformInsightDocument;
  fresh: boolean;
}

interface ModelReply {
  summary?: unknown;
  insights?: unknown;
  recommendations?: unknown;
}

interface WrittenPart {
  summary: LocalizedText | null;
  insights: { title: LocalizedText; description: LocalizedText; severity: InsightSeverity }[];
  recommendations: { title: LocalizedText; reason: LocalizedText; action: string | null }[];
  model: string | null;
}

const text = (value: unknown, max: number): string | null =>
  typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : null;

const both = (value: unknown, max: number): LocalizedText | null => {
  const pair = (value ?? {}) as { ar?: unknown; en?: unknown };
  const ar = text(pair.ar, max);
  if (!ar) return null;
  return { ar, en: text(pair.en, max) ?? ar };
};

@Injectable()
export class GeneratePlatformInsightService {
  private readonly logger = new Logger(GeneratePlatformInsightService.name);

  constructor(
    @InjectModel(PlatformInsight.name) private readonly model: Model<PlatformInsightDocument>,
    private readonly getPlatformHealthService: GetPlatformHealthService,
    private readonly getPlatformAnalyticsPeriodService: GetPlatformAnalyticsPeriodService,
    private readonly findPlatformByIdService: FindPlatformByIdService,
    private readonly scorePlatformService: ScorePlatformService,
    private readonly aiService: AiService,
  ) {}

  private readonly running = new Map<string, Promise<GeneratedInsight | null>>();

  execute(platformId: string, source: InsightSource): Promise<GeneratedInsight | null> {
    const active = this.running.get(platformId);
    if (active) return active;

    const build = this.build(platformId, source).finally(() => this.running.delete(platformId));
    this.running.set(platformId, build);
    return build;
  }

  private async build(platformId: string, source: InsightSource): Promise<GeneratedInsight | null> {
    const platform = new Types.ObjectId(platformId);

    if (source === InsightSource.ASSISTANT) {
      const latest = await this.model.findOne({ platform }).sort({ createdAt: -1 });
      if (latest?.createdAt && Date.now() - latest.createdAt.getTime() < INSIGHT_COOLDOWN_MS) {
        return { insight: latest, fresh: false };
      }
    }

    const [view, analytics, details] = await Promise.all([
      this.getPlatformHealthService.execute(platformId),
      this.getPlatformAnalyticsPeriodService.execute(platformId, AnalyticsPeriod.LAST_30_DAYS),
      this.findPlatformByIdService.execute(platformId),
    ]);
    if (!view?.metrics) return null;

    const { health, metrics } = view;
    const count = (counts: Record<string, number>, type: string) => counts[type] ?? 0;
    const now = analytics.totals.counts;
    const before = analytics.previous.counts;

    const numbers: Record<string, number> = {
      coursesPublished: metrics.coursesPublished,
      studentsTotal: metrics.studentsTotal,
      visits30: count(now, StorefrontEvents.SESSION_STARTED),
      visitsPrev30: count(before, StorefrontEvents.SESSION_STARTED),
      courseViews30: count(now, StorefrontEvents.COURSE_VIEWED),
      checkoutsStarted30: count(now, StorefrontEvents.CHECKOUT_STARTED),
      enrollments30: count(now, BusinessEvents.ENROLLMENT_GRANTED),
      enrollmentsPrev30: count(before, BusinessEvents.ENROLLMENT_GRANTED),
      paidOrders30: count(now, BusinessEvents.ORDER_PAID),
      newStudents30: count(now, BusinessEvents.STUDENT_REGISTERED),
      activeLearners30: metrics.activeLearners30,
      lessonsStarted30: count(now, BusinessEvents.LESSON_STARTED),
      lessonsCompleted30: count(now, BusinessEvents.LESSON_COMPLETED),
      coursesCompleted30: count(now, BusinessEvents.COURSE_COMPLETED),
      revenue30Minor: analytics.totals.revenueMinor,
    };

    const scores = this.scorePlatformService.execute({
      coursesPublished: numbers.coursesPublished,
      studentsTotal: numbers.studentsTotal,
      visits30: numbers.visits30,
      enrollments30: numbers.enrollments30,
      activeLearners30: numbers.activeLearners30,
      lessonsStarted30: numbers.lessonsStarted30,
      lessonsCompleted30: numbers.lessonsCompleted30,
    });

    const written = await this.write({
      name: details.name,
      stage: health.stage,
      numbers,
      scores,
      currency: analytics.currency,
      topSources: analytics.sources.slice(0, 3),
    });

    const insight = await this.model.create({
      platform,
      source,
      periodStart: analytics.from,
      periodEnd: analytics.to,
      stage: health.stage,
      scores,
      numbers,
      ...written,
    });

    return { insight, fresh: true };
  }

  private async write(facts: Record<string, unknown>): Promise<WrittenPart> {
    const empty: WrittenPart = { summary: null, insights: [], recommendations: [], model: null };
    const provider = process.env.ATLAS_PROVIDER === 'chatgpt' ? AiProviderType.CHATGPT : AiProviderType.DEEPSEEK;

    try {
      const reply = await this.aiService.generateJson<ModelReply>({ prompt: buildPrompt(facts), provider });

      const summary = both(reply.summary, 400);
      if (!summary) return empty;

      const severities = new Set<string>(Object.values(InsightSeverity));
      const actions = new Set<string>(INSIGHT_ACTIONS);
      const rows = (value: unknown) => (Array.isArray(value) ? (value as Record<string, unknown>[]) : []);

      const insights: WrittenPart['insights'] = [];
      for (const row of rows(reply.insights)) {
        const title = both(row?.title, 80);
        const description = both(row?.description, 300);
        if (!title || !description) continue;
        insights.push({
          title,
          description,
          severity: severities.has(String(row.severity)) ? (row.severity as InsightSeverity) : InsightSeverity.INFO,
        });
      }

      const recommendations: WrittenPart['recommendations'] = [];
      for (const row of rows(reply.recommendations)) {
        const title = both(row?.title, 80);
        const reason = both(row?.reason, 300);
        if (!title || !reason) continue;
        recommendations.push({ title, reason, action: actions.has(String(row.action)) ? String(row.action) : null });
      }

      return {
        summary,
        insights: insights.slice(0, INSIGHT_MAX_ITEMS),
        recommendations: recommendations.slice(0, INSIGHT_MAX_ITEMS),
        model: provider,
      };
    } catch (error) {
      this.logger.warn(`insight text skipped · ${(error as Error).message}`);
      return empty;
    }
  }
}

const buildPrompt = (facts: Record<string, unknown>): string => `أنت محلّل لمنصّات تعليمية (أكاديميات أونلاين). قدّامك أرقام منصّة واحدة في آخر ٣٠ يومًا ودرجاتها المحسوبة.

اكتب تحليلًا قصيرًا لصاحب المنصّة **بلغتين**: كل نص بيتكتب مرّتين في كائن { "ar": "...", "en": "..." }.
- "ar": عربية فصحى مبسّطة ومهذّبة، بنبرة مستشار ودود — واضحة ومباشرة، من غير عامية ومن غير لغة تقارير جامدة.
- "en": إنجليزي بسيط ومباشر بنفس المعنى والأرقام — مش ترجمة حرفية، ومن غير كلام تسويقي.

القواعد:
- اعتمد على الأرقام اللي قدّامك بس. ماتخترعش رقمًا ولا سببًا مش ظاهر فيها.
- الدرجة اللي قيمتها null معناها مفيش بيانات كفاية — قول كده لو ذكرتها، وماتعتبرهاش ضعفًا.
- الأرقام اللي آخرها Prev30 هي الـ٣٠ يومًا اللي قبل الفترة، للمقارنة.
- revenue30Minor بالوحدة الصغرى (قروش) — اقسم على ١٠٠ لو ذكرت المبلغ.
- الإيراد صافي بعد الاسترجاع: طلب اتدفع واترجّع بيتعدّ في الطلبات المدفوعة ومابيفضلش في الإيراد. إيراد صفر مع طلبات مدفوعة معناه استرجاع، مش خلل.
- "enrollments" = طلاب بقى ليهم وصول لمحتوى (شراء أو منحة أو كود انضمام).
- ماتذكرش أسماء مفاتيح البيانات (زي enrollments30) في أي نص، لا العربي ولا الإنجليزي.

ارجع JSON بالشكل ده بالظبط:
{
  "summary": { "ar": "جملتين أو تلاتة عن حال المنصّة", "en": "..." },
  "insights": [{ "title": { "ar": "عنوان قصير", "en": "..." }, "description": { "ar": "جملة أو اتنين بالرقم اللي يثبتها", "en": "..." }, "severity": "good | info | warning" }],
  "recommendations": [{ "title": { "ar": "خطوة عملية واحدة", "en": "..." }, "reason": { "ar": "ليه دي بالذات، من الأرقام", "en": "..." }, "action": "واحد من القايمة أو null" }]
}

- insights: من ١ لـ${INSIGHT_MAX_ITEMS}. recommendations: من ١ لـ${INSIGHT_MAX_ITEMS}، الأهم أولًا.
- action لازم يكون واحدًا من: ${INSIGHT_ACTIONS.join(' | ')} — أو null لو مفيش مكان مناسب.
  courses = الكورسات والدروس · offers = الأسعار والعروض · theme = شكل واجهة المنصّة · students = الطلاب · payment_methods = طرق الدفع · domains = الدومين · analytics = الأرقام بالتفصيل

البيانات:
${JSON.stringify(facts)}`;
