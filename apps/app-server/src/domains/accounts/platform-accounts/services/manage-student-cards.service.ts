import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import * as QRCode from 'qrcode';
import { STUDENT_CARD } from 'src/shared/constants';
import {
  PlatformAccount,
  PlatformAccountDocument,
} from '../schemas/platform-account.schema';
import {
  readStudentCard,
  signStudentCard,
  studentCardSecret,
  verifyStudentCardSig,
} from '../utils/student-card.util';
import { ClassSessionMode, PlatformAccountStatus, StudentCardScanError } from '@academyos/enums';

export interface IssuedStudentCard {
  accountId: string;
  name: string;
  code: string;
  version: number;
  groups: { _id: string; name: string }[];
  token: string;
  svg: string;
}

@Injectable()
export class ManageStudentCardsService {
  constructor(
    @InjectModel(PlatformAccount.name)
    private readonly model: Model<PlatformAccountDocument>,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  async offered(platformId: string): Promise<boolean> {
    const platform = new Types.ObjectId(platformId);
    const [room, session] = await Promise.all([
      this.connection
        .collection('rooms')
        .findOne(
          { platform, deleted: { $ne: true } },
          { projection: { _id: 1 } },
        ),
      this.connection.collection('classsessions').findOne(
        {
          platform,
          mode: ClassSessionMode.IN_PERSON,
          deleted: { $ne: true },
        },
        { projection: { _id: 1 } },
      ),
    ]);
    return Boolean(room || session);
  }

  async usesCenter(platformId: string): Promise<boolean> {
    const platform = new Types.ObjectId(platformId);
    const [room, price, session] = await Promise.all([
      this.connection
        .collection('rooms')
        .findOne(
          { platform, deleted: { $ne: true } },
          { projection: { _id: 1 } },
        ),
      this.connection
        .collection('tuition_prices')
        .findOne({ platform }, { projection: { _id: 1 } }),
      this.connection
        .collection('classsessions')
        .findOne(
          { platform, deleted: { $ne: true } },
          { projection: { _id: 1 } },
        ),
    ]);
    return Boolean(room || price || session);
  }

  async pick(
    platformId: string,
    by: { students?: string[] | null; group?: string | null },
  ): Promise<string[]> {
    const filter: Record<string, unknown> = {
      platform: new Types.ObjectId(platformId),
      deleted: false,
    };
    if (by.students?.length) {
      filter._id = {
        $in: by.students
          .filter((id) => Types.ObjectId.isValid(id))
          .map((id) => new Types.ObjectId(id)),
      };
    } else {
      filter.status = PlatformAccountStatus.ACTIVE;
      if (by.group) filter.groups = new Types.ObjectId(by.group);
    }
    const rows = await this.model
      .find(filter)
      .select('_id')
      .sort({ displayName: 1, _id: 1 })
      .limit(STUDENT_CARD.printMax)
      .lean();
    return rows.map((row) => String(row._id));
  }

  async issue(
    platformId: string,
    accountIds: string[],
  ): Promise<IssuedStudentCard[]> {
    const ids = [...new Set(accountIds)]
      .filter((id) => Types.ObjectId.isValid(id))
      .slice(0, STUDENT_CARD.printMax);
    const rows = await this.model
      .find({
        _id: { $in: ids.map((id) => new Types.ObjectId(id)) },
        platform: new Types.ObjectId(platformId),
        deleted: false,
      })
      .select('displayName studentCode cardVersion groups account')
      .populate('account', 'fullname')
      .populate('groups', 'name')
      .lean();
    const order = new Map(ids.map((id, index) => [id, index]));
    const secret = studentCardSecret();
    const cards = await Promise.all(
      rows
        .filter((row) => row.studentCode)
        .map(async (row): Promise<IssuedStudentCard> => {
          const version = row.cardVersion ?? 0;
          const token = signStudentCard(
            platformId,
            row.studentCode!,
            version,
            secret,
          );
          const svg = await QRCode.toString(token, {
            type: 'svg',
            margin: 0,
            errorCorrectionLevel: 'M',
          });
          const account = row.account as unknown as {
            fullname?: string;
          } | null;
          const groups = (
            (row.groups ?? []) as unknown as {
              _id: Types.ObjectId;
              name?: string;
            }[]
          ).filter((group) => group && group.name);
          return {
            accountId: String(row._id),
            name: row.displayName || account?.fullname || '—',
            code: row.studentCode!,
            version,
            groups: groups.map((group) => ({
              _id: String(group._id),
              name: group.name!,
            })),
            token,
            svg,
          };
        }),
    );
    return cards.sort(
      (x, y) => order.get(x.accountId)! - order.get(y.accountId)!,
    );
  }

  async resolve(
    platformId: string,
    raw: string,
  ): Promise<
    | { accountId: string; code: string; status: PlatformAccountStatus }
    | { error: StudentCardScanError }
  > {
    const card = readStudentCard(raw);
    if (!card || !verifyStudentCardSig(platformId, card, studentCardSecret()))
      return { error: StudentCardScanError.INVALID };
    const row = await this.model
      .findOne({
        platform: new Types.ObjectId(platformId),
        studentCode: card.code,
        deleted: false,
      })
      .select('cardVersion status')
      .lean();
    if (!row) return { error: StudentCardScanError.INVALID };
    if ((row.cardVersion ?? 0) !== card.version) {
      return {
        error:
          card.version < (row.cardVersion ?? 0)
            ? StudentCardScanError.REPLACED
            : StudentCardScanError.INVALID,
      };
    }
    return { accountId: String(row._id), code: card.code, status: row.status };
  }

  async reissue(platformId: string, accountId: string): Promise<number> {
    if (!Types.ObjectId.isValid(accountId))
      throw new NotFoundException('الطالب غير موجود');
    const filter = {
      _id: new Types.ObjectId(accountId),
      platform: new Types.ObjectId(platformId),
      deleted: false,
    };
    const updated = await this.model
      .findOneAndUpdate(
        { ...filter, cardVersion: { $not: { $gte: STUDENT_CARD.maxVersion } } },
        { $inc: { cardVersion: 1 } },
        { new: true },
      )
      .select('cardVersion')
      .lean();
    if (updated) return updated.cardVersion;
    if (await this.model.exists(filter))
      throw new BadRequestException(
        'تم إصدار الحدّ الأقصى من البطاقات البديلة لهذا الطالب',
      );
    throw new NotFoundException('الطالب غير موجود');
  }
}
