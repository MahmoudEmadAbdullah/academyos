import { Injectable } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import {
  courseFilter,
  currentStaffScope,
} from 'src/shared/utils/staff-scope.util';
import { cachedFor } from 'src/shared/utils/ttl-cache.util';
import {
  QuestionBankFolder,
  QuestionBankFolderDocument,
} from '../schemas/question-bank-folder.schema';
import {
  QuestionBank,
  QuestionBankDocument,
} from '../schemas/question-bank.schema';
import { Question, QuestionDocument } from '../schemas/question.schema';

export interface QuestionBankFolderSummary {
  folder: QuestionBankFolderDocument;
  courseTitle: string | null;
  banks: number;
  questions: number;
  practice: number;
  lessonsCovered: number;
  lessonsTotal: number;
}

const GENERAL_FOLDER = 'بنوك عامّة';

@Injectable()
export class FindQuestionBankFoldersService {
  constructor(
    @InjectModel(QuestionBankFolder.name)
    private readonly folderModel: Model<QuestionBankFolderDocument>,
    @InjectModel(QuestionBank.name)
    private readonly bankModel: Model<QuestionBankDocument>,
    @InjectModel(Question.name)
    private readonly questionModel: Model<QuestionDocument>,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  async execute(platformId: string): Promise<QuestionBankFolderSummary[]> {
    const platform = new Types.ObjectId(platformId);
    await cachedFor(`bank-folders:${platformId}`, 30_000, () =>
      this.adoptLegacy(platform),
    );

    const folders = await this.folderModel
      .find({ platform, deleted: false, ...courseFilter(currentStaffScope()) })
      .sort({ order: 1, createdAt: 1 });
    if (!folders.length) return [];

    const banks = await this.bankModel
      .find({
        platform,
        deleted: false,
        folder: { $in: folders.map((folder) => folder._id) },
      })
      .select('folder lessons practiceEnabled')
      .lean();
    const courseIds = folders
      .map((folder) => folder.course)
      .filter((id): id is Types.ObjectId => Boolean(id));
    type Row = { _id: Types.ObjectId; count?: number; title?: string; course?: Types.ObjectId };
    const [questions, courses, lessons] = (await Promise.all([
      banks.length
        ? this.questionModel.aggregate<{ _id: Types.ObjectId; count: number }>([
            {
              $match: {
                platform,
                deleted: false,
                bank: { $in: banks.map((bank) => bank._id) },
              },
            },
            { $group: { _id: '$bank', count: { $sum: 1 } } },
          ])
        : [],
      courseIds.length
        ? this.connection
            .collection('courses')
            .find({ _id: { $in: courseIds } }, { projection: { title: 1 } })
            .toArray()
        : [],
      courseIds.length
        ? this.connection
            .collection('lessons')
            .find(
              { course: { $in: courseIds }, deleted: { $ne: true } },
              { projection: { course: 1 } },
            )
            .toArray()
        : [],
    ])) as [Row[], Row[], Row[]];
    const questionsOf = new Map<string, number>(
      questions.map((row) => [String(row._id), row.count] as [string, number]),
    );
    const titleOf = new Map<string, string>(
      courses.map(
        (course) =>
          [String(course._id), String(course.title ?? '')] as [string, string],
      ),
    );
    const lessonCourse = new Map<string, string>(
      lessons.map(
        (lesson) =>
          [String(lesson._id), String(lesson.course)] as [string, string],
      ),
    );

    return folders.map((folder) => {
      const mine = banks.filter(
        (bank) => String(bank.folder) === String(folder._id),
      );
      const course = folder.course ? String(folder.course) : null;
      const covered = new Set(
        mine
          .flatMap((bank) => (bank.lessons ?? []).map(String))
          .filter((lesson) => course && lessonCourse.get(lesson) === course),
      );
      return {
        folder,
        courseTitle: course ? (titleOf.get(course) ?? null) : null,
        banks: mine.length,
        questions: mine.reduce(
          (sum, bank) => sum + (questionsOf.get(String(bank._id)) ?? 0),
          0,
        ),
        practice: mine.filter((bank) => bank.practiceEnabled).length,
        lessonsCovered: covered.size,
        lessonsTotal: course
          ? [...lessonCourse.values()].filter((id) => id === course).length
          : 0,
      };
    });
  }

  async adoptLegacy(platform: Types.ObjectId): Promise<void> {
    const loose = await this.bankModel
      .find({ platform, deleted: false, folder: null })
      .select('course')
      .lean();
    if (!loose.length) return;

    const courses = [
      ...new Set(loose.map((bank) => (bank.course ? String(bank.course) : ''))),
    ];
    const titles = await this.connection
      .collection('courses')
      .find(
        {
          _id: {
            $in: courses.filter(Boolean).map((id) => new Types.ObjectId(id)),
          },
        },
        { projection: { title: 1 } },
      )
      .toArray();
    const titleOf = new Map<string, string>(
      titles.map(
        (course) =>
          [String(course._id), String(course.title ?? '')] as [string, string],
      ),
    );
    const count = await this.folderModel.countDocuments({
      platform,
      deleted: false,
    });

    for (const [index, course] of courses.entries()) {
      let folder: QuestionBankFolderDocument | null;
      if (course) {
        folder = await this.folderModel
          .findOneAndUpdate(
            { platform, course: new Types.ObjectId(course), deleted: false },
            {
              $setOnInsert: {
                name: (titleOf.get(course) || 'كورس').slice(0, 120),
                order: count + index,
                description: null,
              },
            },
            { upsert: true, new: true },
          )
          .catch(() =>
            this.folderModel.findOne({
              platform,
              course: new Types.ObjectId(course),
              deleted: false,
            }),
          );
      } else {
        folder =
          (await this.folderModel.findOne({
            platform,
            course: null,
            deleted: false,
            name: GENERAL_FOLDER,
          })) ??
          (await this.folderModel.create({
            platform,
            course: null,
            name: GENERAL_FOLDER,
            order: count + index,
          }));
      }
      if (!folder) continue;
      await this.bankModel.updateMany(
        {
          platform,
          deleted: false,
          folder: null,
          course: course ? new Types.ObjectId(course) : null,
        },
        { $set: { folder: folder._id } },
      );
    }
  }
}
