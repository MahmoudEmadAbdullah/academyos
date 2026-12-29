import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  PlatformAccount,
  PlatformAccountDocument,
} from 'src/domains/accounts/platform-accounts/schemas/platform-account.schema';
import {
  makeStudentCode,
  STUDENT_CODE_SEQ_MAX,
  studentCodeSeq,
} from '../utils/student-code.util';

@Injectable()
export class EnsureStudentCodesService {
  constructor(
    @InjectModel(PlatformAccount.name)
    private readonly accountModel: Model<PlatformAccountDocument>,
  ) {}

  async execute(
    platformId: string,
    accountIds: string[],
  ): Promise<Map<string, string>> {
    const platform = new Types.ObjectId(platformId);
    const ids = [...new Set(accountIds)]
      .filter((id) => Types.ObjectId.isValid(id))
      .map((id) => new Types.ObjectId(id));
    const rows = await this.accountModel
      .find({ _id: { $in: ids }, platform })
      .select('studentCode')
      .lean();
    const codes = new Map(
      rows
        .filter((row) => row.studentCode)
        .map((row) => [String(row._id), row.studentCode!]),
    );
    const missing = rows
      .filter((row) => !row.studentCode)
      .map((row) => row._id);
    if (!missing.length) return codes;

    let next = await this.nextSeq(platform);
    for (const _id of missing) {
      for (;;) {
        if (next > STUDENT_CODE_SEQ_MAX)
          throw new BadRequestException('نفدت أرقام الطلاب في هذه المنصّة');
        const code = makeStudentCode(next);
        try {
          const updated = await this.accountModel
            .findOneAndUpdate(
              { _id, platform, studentCode: null },
              { $set: { studentCode: code } },
              { new: true },
            )
            .select('studentCode')
            .lean();
          const final =
            updated?.studentCode ??
            (await this.accountModel.findById(_id).select('studentCode').lean())
              ?.studentCode;
          if (final) codes.set(String(_id), final);
          if (updated) next += 1;
          break;
        } catch (error) {
          if ((error as { code?: number }).code !== 11000) throw error;
          next = await this.nextSeq(platform);
        }
      }
    }
    return codes;
  }

  async owner(platformId: string, code: string): Promise<string | null> {
    const row = await this.accountModel
      .findOne({ platform: new Types.ObjectId(platformId), studentCode: code })
      .select('_id')
      .lean();
    return row ? String(row._id) : null;
  }

  private async nextSeq(platform: Types.ObjectId): Promise<number> {
    const last = await this.accountModel
      .findOne({ platform, studentCode: { $type: 'string' } })
      .sort({ studentCode: -1 })
      .select('studentCode')
      .lean();
    return last?.studentCode ? studentCodeSeq(last.studentCode) + 1 : 1;
  }
}
