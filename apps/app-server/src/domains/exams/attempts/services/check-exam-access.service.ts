import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  PlatformAccount,
  PlatformAccountDocument,
} from 'src/domains/accounts/platform-accounts/schemas/platform-account.schema';
import {
  CheckCourseAccessService,
  covers,
} from 'src/domains/courses/access/services/check-course-access.service';
import { ExamDocument } from '../../exams/schemas/exam.schema';
import { ExamAudience } from '@academyos/enums';

@Injectable()
export class CheckExamAccessService {
  constructor(
    @InjectModel(PlatformAccount.name)
    private readonly accountModel: Model<PlatformAccountDocument>,
    private readonly checkCourseAccessService: CheckCourseAccessService,
  ) {}

  async filter<T extends ExamDocument>(
    platformId: string,
    platformAccountId: string,
    exams: T[],
  ): Promise<T[]> {
    if (!exams.length) return [];
    const platform = new Types.ObjectId(platformId);

    const [account, entitlements] = await Promise.all([
      this.accountModel
        .findOne({
          _id: new Types.ObjectId(platformAccountId),
          platform,
          deleted: false,
        })
        .select('groups')
        .lean(),
      exams.some((exam) => exam.audience === ExamAudience.COURSE)
        ? this.checkCourseAccessService.activeEntitlements(
            platformAccountId,
            platform,
          )
        : Promise.resolve([]),
    ]);
    if (!account) return [];

    const groups = new Set((account.groups ?? []).map(String));

    return exams.filter((exam) => {
      if (exam.audience === ExamAudience.ALL) return true;
      if (exam.audience === ExamAudience.GROUP)
        return Boolean(exam.group) && groups.has(String(exam.group));
      return (
        Boolean(exam.course) &&
        entitlements.some((row) => covers(row, exam.course as Types.ObjectId))
      );
    });
  }

  async allowed(
    platformId: string,
    platformAccountId: string,
    exam: ExamDocument,
  ): Promise<boolean> {
    return (
      (await this.filter(platformId, platformAccountId, [exam])).length > 0
    );
  }
}
