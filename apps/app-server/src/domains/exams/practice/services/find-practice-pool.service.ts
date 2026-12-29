import { resultsOpen } from '../../exams/utils/result-visibility.util';
import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  CheckCourseAccessService,
  covers,
} from 'src/domains/courses/access/services';
import {
  Course,
  CourseDocument,
} from 'src/domains/courses/courses/schemas/course.schema';
import {
  ExamAttempt,
  ExamAttemptDocument,
} from '../../attempts/schemas/exam-attempt.schema';
import { Exam, ExamDocument } from '../../exams/schemas/exam.schema';
import {
  ExamForm,
  ExamFormDocument,
} from '../../exams/schemas/exam-form.schema';
import {
  QuestionBank,
  QuestionBankDocument,
} from '../../question-banks/schemas/question-bank.schema';
import {
  Question,
  QuestionDocument,
} from '../../question-banks/schemas/question.schema';
import { AttemptStatus, CourseAccess, CourseStatus, QuestionType } from '@academyos/enums';

export interface PracticePool {
  banks: Types.ObjectId[];
  questions: { id: string; tags: string[] }[];
}

const MAX_POOL = 5000;
const MAX_ATTEMPTS = 20;

@Injectable()
export class FindPracticePoolService {
  constructor(
    @InjectModel(QuestionBank.name)
    private readonly bankModel: Model<QuestionBankDocument>,
    @InjectModel(Question.name)
    private readonly questionModel: Model<QuestionDocument>,
    @InjectModel(Course.name)
    private readonly courseModel: Model<CourseDocument>,
    @InjectModel(ExamAttempt.name)
    private readonly attemptModel: Model<ExamAttemptDocument>,
    @InjectModel(Exam.name) private readonly examModel: Model<ExamDocument>,
    @InjectModel(ExamForm.name)
    private readonly formModel: Model<ExamFormDocument>,
    private readonly checkCourseAccessService: CheckCourseAccessService,
  ) {}

  async execute(
    platformId: string,
    platformAccountId: string,
  ): Promise<PracticePool> {
    const banks = await this.banks(platformId, platformAccountId);
    if (!banks.length) return { banks: [], questions: [] };

    const questions = await this.questionModel
      .find({
        platform: new Types.ObjectId(platformId),
        bank: { $in: banks },
        deleted: false,
        type: { $in: [QuestionType.MCQ, QuestionType.TRUE_FALSE] },
      })
      .select('tags')
      .limit(MAX_POOL)
      .lean();

    return {
      banks,
      questions: questions.map((row) => ({
        id: String(row._id),
        tags: row.tags ?? [],
      })),
    };
  }

  async banks(
    platformId: string,
    platformAccountId: string,
  ): Promise<Types.ObjectId[]> {
    const platform = new Types.ObjectId(platformId);

    const enabled = await this.bankModel
      .find({
        platform,
        deleted: false,
        practiceEnabled: true,
        practiceCourse: { $ne: null },
      })
      .select('practiceCourse')
      .lean();
    if (!enabled.length) return [];

    const [courses, active] = await Promise.all([
      this.courseModel
        .find({
          _id: { $in: enabled.map((bank) => bank.practiceCourse) },
          platform,
          deleted: false,
          status: CourseStatus.PUBLISHED,
        })
        .select('access')
        .lean(),
      this.checkCourseAccessService.activeEntitlements(
        platformAccountId,
        platform,
      ),
    ]);

    const open = new Set(
      courses
        .filter(
          (course) =>
            course.access === CourseAccess.FREE ||
            active.some((row) => covers(row, course._id)),
        )
        .map((course) => String(course._id)),
    );

    return enabled
      .filter((bank) => open.has(String(bank.practiceCourse)))
      .map((bank) => bank._id);
  }

  async examWeakTags(
    platformId: string,
    platformAccountId: string,
  ): Promise<Set<string>> {
    const platform = new Types.ObjectId(platformId);

    const attempts = await this.attemptModel
      .find({
        platform,
        platformAccount: new Types.ObjectId(platformAccountId),
        status: AttemptStatus.GRADED,
      })
      .sort({ submittedAt: -1 })
      .limit(MAX_ATTEMPTS)
      .select('exam form answers.question answers.score')
      .lean();
    if (!attempts.length) return new Set();

    const exams = await this.examModel
      .find({ _id: { $in: attempts.map((attempt) => attempt.exam) }, platform })
      .select('status closesAt resultPolicy resultsReleasedAt releaseAt')
      .lean();
    const visible = new Set(
      exams
        .filter((exam) => resultsOpen(exam, new Date()))
        .map((exam) => String(exam._id)),
    );

    const shown = attempts.filter((attempt) =>
      visible.has(String(attempt.exam)),
    );
    if (!shown.length) return new Set();

    const forms = await this.formModel
      .find({ _id: { $in: shown.map((attempt) => attempt.form) }, platform })
      .select('questions._id questions.tags')
      .lean();
    const tagsOf = new Map<string, string[]>();
    for (const form of forms)
      for (const question of form.questions)
        tagsOf.set(String(question._id), question.tags ?? []);

    const weak = new Set<string>();
    for (const attempt of shown) {
      for (const answer of attempt.answers ?? []) {
        if (answer.score !== 0) continue;
        for (const tag of tagsOf.get(String(answer.question)) ?? [])
          weak.add(tag);
      }
    }
    return weak;
  }
}
