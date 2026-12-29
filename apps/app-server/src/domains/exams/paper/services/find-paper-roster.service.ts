import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  PlatformAccount,
  PlatformAccountDocument,
} from 'src/domains/accounts/platform-accounts/schemas/platform-account.schema';
import { FindEntitledAccountsService } from 'src/domains/courses/access/services/find-entitled-accounts.service';
import { ExamDocument } from '../../exams/schemas/exam.schema';
import { ExamAudience, PlatformAccountStatus } from '@academyos/enums';

@Injectable()
export class FindPaperRosterService {
  constructor(
    @InjectModel(PlatformAccount.name)
    private readonly accountModel: Model<PlatformAccountDocument>,
    private readonly findEntitledAccountsService: FindEntitledAccountsService,
  ) {}

  async execute(exam: ExamDocument): Promise<string[]> {
    const platform = exam.platform;
    const base = {
      platform,
      deleted: false,
      status: PlatformAccountStatus.ACTIVE,
    };

    if (exam.audience === ExamAudience.GROUP) {
      if (!exam.group) return [];
      const rows = await this.accountModel
        .find({ ...base, groups: exam.group })
        .select('_id')
        .lean();
      return rows.map((row) => String(row._id));
    }

    const rows = await this.accountModel.find(base).select('_id').lean();
    const ids = rows.map((row) => String(row._id));
    if (exam.audience === ExamAudience.ALL) return ids;

    if (!exam.course) return [];
    const entitled = await this.findEntitledAccountsService.execute(
      String(platform),
    );
    const course =
      entitled.byCourse.get(String(exam.course)) ?? new Set<string>();
    return ids.filter((id) => entitled.all.has(id) || course.has(id));
  }
}
