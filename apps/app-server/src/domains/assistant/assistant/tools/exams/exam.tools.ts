import type { ToolDefinition } from '../../shared/tool.types';
import { toolError, toolFailure } from '../../shared/tool-error';
import { id, text } from '../tool.helpers';
import { ExamDelivery, PlatformAction } from '@academyos/enums';

const percent = (ratio: number | null | undefined): number | null =>
  ratio === null || ratio === undefined ? null : Math.round(ratio * 1000) / 10;

const FOLLOW_UP_MAX = 25;

export const listExamsTool: ToolDefinition = {
  feature: 'exams',
  requiredActions: [PlatformAction.PLATFORM_EXAMS_READ],
  schema: {
    type: 'function',
    function: {
      name: 'listExams',
      description:
        'الامتحانات / قايمة الامتحانات: كل امتحانات المنصّة (أونلاين وورقي) بحالتها وعدد اللي امتحنوا واتصحّحوا واللي مستنّي تصحيح، وهل النتيجة اتعلنت. استخدمها لـ«امتحاناتي»، «فيه امتحان مستنّي تصحيح؟»، وقبل examReport عشان تجيب معرّف الامتحان.',
      parameters: {
        type: 'object',
        properties: {
          delivery: { type: 'string', enum: ['online', 'paper'], description: 'ورقي بس أو أونلاين بس — من غيرها الكل' },
        },
        additionalProperties: false,
      },
    },
  },
  handler: async (args, ctx) => {
    try {
      const wanted = args.delivery === 'paper' ? ExamDelivery.PAPER : args.delivery === 'online' ? ExamDelivery.ONLINE : null;
      const rows = await ctx.services.findExams.execute(ctx.platformId);
      const exams = rows
        .filter(({ exam }) => !wanted || (exam.delivery ?? ExamDelivery.ONLINE) === wanted)
        .slice(0, 25)
        .map(({ exam, counts }) => ({
          id: id(exam._id),
          title: exam.title,
          status: exam.status,
          delivery: (exam.delivery ?? ExamDelivery.ONLINE).toLowerCase(),
          resultsAnnounced: Boolean(exam.resultsReleasedAt),
          submitted: counts.submitted,
          graded: counts.graded,
          answersToReview: counts.toReview,
        }));
      return { total: rows.length, exams };
    } catch (error) {
      return toolFailure('list_exams_failed', error);
    }
  },
};

export const listPaperExamsTool: ToolDefinition = {
  feature: 'exams',
  requiredActions: [PlatformAction.PLATFORM_EXAMS_READ],
  schema: {
    type: 'function',
    function: {
      name: 'listPaperExams',
      description:
        'التصحيح الورقي / الأوراق المرفوعة: لكل امتحان ورقي كام ورقة اتطبعت ووصلت واتصحّحت بالكامل، ومتوسّط النتايج، وكام طالب تحت حدّ المتابعة، وكام دايرة مش واضحة وإجابة مقالية مستنّية مصحّح، وكام ورقة احتياطية من غير صاحب. استخدمها لـ«وصلت كام ورقة»، «فاضل إيه في التصحيح»، «مين لسه ماسلّمش ورقته».',
      parameters: { type: 'object', properties: {}, additionalProperties: false },
    },
  },
  handler: async (_args, ctx) => {
    try {
      const rows = await ctx.services.findPaperOverview.execute(ctx.platformId);
      return {
        exams: rows.slice(0, 25).map((row) => ({
          id: id(row.exam._id),
          title: row.exam.title,
          resultsAnnounced: Boolean(row.exam.resultsReleasedAt),
          printed: row.printed,
          received: row.received,
          missing: Math.max(0, row.printed - row.received),
          fullyGraded: row.graded,
          averagePercent: percent(row.average),
          belowFollowUpLine: row.below,
          unclearBubbles: row.marksToReview,
          essaysToGrade: row.essaysToGrade,
          unassignedSpareSheets: row.unassigned,
        })),
      };
    } catch (error) {
      return toolFailure('list_paper_exams_failed', error);
    }
  },
};

export const examReportTool: ToolDefinition = {
  feature: 'exams',
  requiredActions: [PlatformAction.PLATFORM_EXAMS_READ],
  schema: {
    type: 'function',
    function: {
      name: 'examReport',
      description:
        'تقرير الامتحان / نتيجة الامتحان / الأبواب الضعيفة / مين محتاج متابعة بعد الامتحان: المتوسّط وأعلى وأقل درجة وتوزيع الدرجات، الأبواب (وسوم الأسئلة) من الأضعف، وأسماء الطلاب اللي تحت الحدّ أو نزلوا عن امتحانهم اللي قبله. على الإجابات المصحّحة بس. محتاج معرّف الامتحان من listExams أو listPaperExams.',
      parameters: {
        type: 'object',
        properties: { examId: { type: 'string', description: 'معرّف الامتحان' } },
        required: ['examId'],
        additionalProperties: false,
      },
    },
  },
  handler: async (args, ctx) => {
    const examId = text(args.examId);
    if (!examId) return toolError('exam_required', 'محتاج معرّف الامتحان — هاته من listExams');
    try {
      const stats = await ctx.services.getExamStats.execute(ctx.platformId, examId);
      const follow = stats.followUp.slice(0, FOLLOW_UP_MAX);
      const names = await ctx.services.findPlatformAccountNames.execute(ctx.platformId, follow.map((row) => row.platformAccount));
      return {
        graded: stats.graded,
        averagePercent: percent(stats.average),
        highestPercent: percent(stats.highest),
        lowestPercent: percent(stats.lowest),
        distribution: ['0-20', '20-40', '40-60', '60-80', '80-100'].map((band, i) => ({ band, students: stats.distribution[i] ?? 0 })),
        weakestTopics: stats.tags.slice(0, 8).map((tag) => ({ tag: tag.tag, questions: tag.questions, successPercent: percent(tag.successRate) })),
        hardestQuestions: stats.questions
          .filter((question) => question.successRate !== null)
          .sort((a, b) => (a.successRate ?? 0) - (b.successRate ?? 0))
          .slice(0, 5)
          .map((question) => ({ text: question.text.slice(0, 160), successPercent: percent(question.successRate) })),
        followUp: follow.map((row) => ({
          name: names.get(row.platformAccount) ?? null,
          percent: percent(row.ratio),
          previousPercent: percent(row.previous),
          reasons: row.reasons,
        })),
        followUpTotal: stats.followUp.length,
      };
    } catch (error) {
      return toolFailure('exam_report_failed', error);
    }
  },
};
