import { currentStaffScope } from 'src/shared/utils/staff-scope.util';
import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { EXAM_BANKS_MAX, EXAM_FORMS_MAX, EXAM_LESSONS_MAX, EXAM_QUESTIONS_MAX, PAPER_ESSAY_LINES_MAX } from 'src/shared/constants';
import { FindStudentGroupService } from 'src/domains/courses/access/services/find-student-group.service';
import { FindPlatformCourseService } from 'src/domains/courses/courses/services/find-platform-course.service';
import { FindLessonService } from 'src/domains/courses/courses/services/find-lesson.service';
import { FindQuestionBankService } from '../../question-banks/services/find-question-bank.service';
import { BlueprintSlot, Exam, ExamDocument } from '../schemas/exam.schema';
import { FindExamService } from './find-exam.service';
import { blueprintBanks } from '../utils/blueprint.util';
import {
  AssessmentType,
  ExamAudience,
  ExamDelivery,
  ExamGradingMode,
  ExamKind,
  ExamResultPolicy,
  ExamReveal,
  PaperAnswerScript,
  QuestionDifficulty,
  QuestionType,
} from '@academyos/enums';

export interface SaveExamData {
  title?: string;
  instructions?: string | null;
  audience?: ExamAudience;
  course?: string | null;
  group?: string | null;
  blueprint?: {
    bank?: string | null;
    banks?: string[] | null;
    forms?: number;
    slots?: {
      type: QuestionType;
      difficulty?: QuestionDifficulty | null;
      bank?: string | null;
      count: number;
    }[];
    tags?: string[];
  } | null;
  lessons?: string[] | null;
  assessment?: AssessmentType | null;
  opensAt?: Date | null;
  closesAt?: Date | null;
  durationMin?: number | null;
  shuffleQuestions?: boolean;
  shuffleOptions?: boolean;
  gradingMode?: ExamGradingMode;
  resultPolicy?: ExamResultPolicy;
  releaseAt?: Date | null;
  reveal?: ExamReveal;
  delivery?: ExamDelivery;
  kind?: ExamKind;
  lesson?: string | null;
  paperEssayLines?: number | null;
  paperAnswerScript?: PaperAnswerScript;
  paperAiReading?: boolean;
}

@Injectable()
export class SaveExamService {
  constructor(
    @InjectModel(Exam.name) private readonly model: Model<ExamDocument>,
    private readonly findExamService: FindExamService,
    private readonly findQuestionBankService: FindQuestionBankService,
    private readonly findPlatformCourseService: FindPlatformCourseService,
    private readonly findStudentGroupService: FindStudentGroupService,
    private readonly findLessonService: FindLessonService,
  ) {}

  async execute(
    platformId: string,
    id: string | null,
    data: SaveExamData,
    userId?: string | null,
  ): Promise<ExamDocument> {
    const exam = id
      ? await this.findExamService.draft(platformId, id)
      : new this.model({
          platform: new Types.ObjectId(platformId),
          createdBy: userId ? new Types.ObjectId(userId) : null,
        });

    const title = data.title?.trim();
    if (!id && !title) throw new BadRequestException('عنوان الامتحان مطلوب');
    if (data.title !== undefined) {
      if (!title) throw new BadRequestException('عنوان الامتحان مطلوب');
      exam.title = title.slice(0, 160);
    }
    if (
      data.delivery !== undefined &&
      data.delivery !== (exam.delivery ?? ExamDelivery.ONLINE)
    ) {
      if (id)
        throw new BadRequestException(
          'لا يمكن تغيير طريقة أداء الامتحان بعد إنشائه',
        );
      exam.delivery = data.delivery;
    }
    if (data.kind !== undefined && data.kind !== (exam.kind ?? ExamKind.EXAM)) {
      if (id)
        throw new BadRequestException(
          'لا يمكن تحويل الامتحان إلى واجب أو العكس بعد إنشائه',
        );
      exam.kind = data.kind;
    }
    const homework = exam.kind === ExamKind.HOMEWORK;
    if (homework && exam.delivery === ExamDelivery.PAPER)
      throw new BadRequestException('الواجب يُحلّ على الموقع فقط');
    const paper = exam.delivery === ExamDelivery.PAPER;

    if (data.instructions !== undefined)
      exam.instructions = data.instructions?.trim().slice(0, 2000) || null;

    if (data.audience !== undefined) {
      exam.audience = data.audience;
      exam.course = null;
      exam.group = null;

      if (data.audience === ExamAudience.COURSE) {
        if (!data.course) throw new BadRequestException('يُرجى اختيار الكورس');
        exam.course = (
          await this.findPlatformCourseService.execute(platformId, data.course)
        )._id;
      }
      if (data.audience === ExamAudience.GROUP) {
        if (!data.group) throw new BadRequestException('يُرجى اختيار المجموعة');
        exam.group = (
          await this.findStudentGroupService.execute(platformId, data.group)
        )._id;
      }
    }
    if (homework) {
      if (data.audience !== undefined && data.audience !== ExamAudience.COURSE)
        throw new BadRequestException('جمهور الواجب هو طلاب الكورس');
      if (data.lesson !== undefined) {
        exam.lesson = data.lesson
          ? (await this.findLessonService.execute(platformId, data.lesson))._id
          : null;
      }
      if (exam.lesson && exam.course) {
        const lesson = await this.findLessonService.execute(
          platformId,
          String(exam.lesson),
        );
        if (String(lesson.course) !== String(exam.course))
          throw new BadRequestException('الدرس ليس من كورس الواجب');
      }
    } else if (data.lesson) {
      throw new BadRequestException('الربط بدرس للواجب فقط');
    }

    if (data.lessons !== undefined) {
      if (homework) throw new BadRequestException('الواجب على درس واحد');
      const ids = [
        ...new Set(
          (data.lessons ?? []).filter((id) => Types.ObjectId.isValid(id)),
        ),
      ].slice(0, EXAM_LESSONS_MAX);
      const lessons = await Promise.all(
        ids.map((lesson) => this.findLessonService.execute(platformId, lesson)),
      );
      if (
        lessons.length &&
        (!exam.course ||
          lessons.some(
            (lesson) => String(lesson.course) !== String(exam.course),
          ))
      ) {
        throw new BadRequestException('الدروس المختارة ليست من كورس الامتحان');
      }
      exam.lessons = lessons.map((lesson) => lesson._id);
    }
    if (data.assessment !== undefined) {
      if (
        data.assessment &&
        !Object.values(AssessmentType).includes(data.assessment)
      )
        throw new BadRequestException('نوع التقييم غير معروف');
      exam.assessment = homework ? null : (data.assessment ?? null);
    }

    if (
      currentStaffScope() &&
      (exam.audience !== ExamAudience.COURSE || !exam.course)
    ) {
      throw new BadRequestException('يُرجى اختيار الكورس');
    }

    if (data.blueprint) {
      const next = { ...exam.blueprint };

      const requested =
        data.blueprint.banks !== undefined
          ? (data.blueprint.banks ?? [])
          : data.blueprint.bank !== undefined
            ? data.blueprint.bank
              ? [data.blueprint.bank]
              : []
            : null;
      if (requested) {
        const ids = [...new Set(requested)];
        if (ids.length > EXAM_BANKS_MAX)
          throw new BadRequestException(
            `الحدّ الأقصى ${EXAM_BANKS_MAX} بنكًا للامتحان`,
          );
        const banks = await Promise.all(
          ids.map((bank) =>
            this.findQuestionBankService.execute(platformId, bank),
          ),
        );
        if (
          exam.course &&
          banks.some(
            (bank) =>
              bank.course && String(bank.course) !== String(exam.course),
          )
        ) {
          throw new BadRequestException(
            'بنوك الأسئلة يجب أن تكون من كورس الامتحان',
          );
        }
        next.banks = banks.map((bank) => bank._id);
        next.bank = next.banks[0] ?? null;
      }
      if (data.blueprint.forms !== undefined) {
        if (
          !Number.isInteger(data.blueprint.forms) ||
          data.blueprint.forms < 1 ||
          data.blueprint.forms > EXAM_FORMS_MAX
        ) {
          throw new BadRequestException(
            `عدد النماذج من ١ إلى ${EXAM_FORMS_MAX}`,
          );
        }
        next.forms = data.blueprint.forms;
      }
      if (data.blueprint.slots !== undefined)
        next.slots = cleanSlots(data.blueprint.slots, blueprintBanks(next));
      if (data.blueprint.tags !== undefined) {
        next.tags = [
          ...new Set(
            data.blueprint.tags.map((tag) => tag.trim()).filter(Boolean),
          ),
        ].slice(0, 20);
      }

      exam.blueprint = next;
      exam.markModified('blueprint');
    }

    if (data.opensAt !== undefined) exam.opensAt = data.opensAt;
    if (data.closesAt !== undefined) exam.closesAt = data.closesAt;
    if (exam.opensAt && exam.closesAt && exam.closesAt <= exam.opensAt) {
      throw new BadRequestException('يجب أن يكون موعد الإغلاق بعد موعد الفتح');
    }

    if (data.durationMin !== undefined) {
      if (
        data.durationMin !== null &&
        (!Number.isInteger(data.durationMin) ||
          data.durationMin < 1 ||
          data.durationMin > 600)
      ) {
        throw new BadRequestException('مدّة الامتحان من دقيقة إلى ٦٠٠ دقيقة');
      }
      exam.durationMin = data.durationMin;
    }

    if (data.shuffleQuestions !== undefined)
      exam.shuffleQuestions = data.shuffleQuestions;
    if (data.shuffleOptions !== undefined)
      exam.shuffleOptions = data.shuffleOptions;
    if (data.gradingMode !== undefined) exam.gradingMode = data.gradingMode;
    if (data.resultPolicy !== undefined) exam.resultPolicy = data.resultPolicy;
    if (data.releaseAt !== undefined) exam.releaseAt = data.releaseAt;
    if (exam.resultPolicy !== ExamResultPolicy.SCHEDULED) exam.releaseAt = null;
    if (data.reveal !== undefined) exam.reveal = data.reveal;

    if (data.paperEssayLines !== undefined) {
      const lines = data.paperEssayLines;
      if (
        lines !== null &&
        (!Number.isInteger(lines) || lines < 1 || lines > PAPER_ESSAY_LINES_MAX)
      ) {
        throw new BadRequestException(
          `عدد سطور مربّع المقالي من ١ إلى ${PAPER_ESSAY_LINES_MAX}`,
        );
      }
      exam.paper = {
        ...(exam.paper ?? {
          answerScript: null,
          aiReading: false,
          aiLockUntil: null,
        }),
        essayLines: lines,
      };
      exam.markModified('paper');
    }
    if (
      data.paperAnswerScript !== undefined ||
      data.paperAiReading !== undefined
    ) {
      exam.paper = {
        ...(exam.paper ?? {
          essayLines: null,
          answerScript: null,
          aiReading: false,
          aiLockUntil: null,
        }),
        ...(data.paperAnswerScript !== undefined
          ? { answerScript: data.paperAnswerScript }
          : {}),
        ...(data.paperAiReading !== undefined
          ? { aiReading: data.paperAiReading }
          : {}),
      };
      exam.markModified('paper');
    }

    if (paper) {
      exam.opensAt = null;
      exam.closesAt = null;
      exam.durationMin = null;
      exam.shuffleQuestions = false;
      exam.shuffleOptions = false;
      exam.gradingMode = ExamGradingMode.MANUAL;
      exam.resultPolicy = ExamResultPolicy.MANUAL;
    }

    return exam.save();
  }
}

function cleanSlots(
  slots: {
    type: QuestionType;
    difficulty?: QuestionDifficulty | null;
    bank?: string | null;
    count: number;
  }[],
  banks: Types.ObjectId[],
): BlueprintSlot[] {
  const types = new Set<string>(Object.values(QuestionType));
  const difficulties = new Set<string>(Object.values(QuestionDifficulty));
  const allowed = new Set(banks.map(String));
  const merged = new Map<string, BlueprintSlot>();

  for (const slot of slots) {
    const difficulty = slot.difficulty ?? null;
    if (
      !types.has(slot.type) ||
      (difficulty !== null && !difficulties.has(difficulty))
    )
      throw new BadRequestException('خانة غير معروفة في مخطّط الامتحان');
    if (!Number.isInteger(slot.count) || slot.count < 0)
      throw new BadRequestException('يجب أن يكون عدد الأسئلة رقمًا صحيحًا');
    if (slot.bank && !allowed.has(slot.bank))
      throw new BadRequestException('خانة من بنك ليس ضمن بنوك الامتحان');
    if (!slot.count) continue;

    const key = `${slot.type}:${difficulty ?? '*'}:${slot.bank ?? '*'}`;
    const existing = merged.get(key);
    merged.set(key, {
      type: slot.type,
      difficulty,
      bank: slot.bank ? new Types.ObjectId(slot.bank) : null,
      count: (existing?.count ?? 0) + slot.count,
    });
  }

  const result = [...merged.values()];
  if (result.reduce((sum, slot) => sum + slot.count, 0) > EXAM_QUESTIONS_MAX) {
    throw new BadRequestException(
      `الحدّ الأقصى لأسئلة النموذج ${EXAM_QUESTIONS_MAX}`,
    );
  }
  return result;
}
