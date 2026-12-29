import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import {
  PlatformAccount,
  PlatformAccountDocument,
} from 'src/domains/accounts/platform-accounts/schemas/platform-account.schema';
import { PlatformAccountStatus } from '@academyos/enums';

export interface StudentContact {
  name: string;
  email: string | null;
  phone: string | null;
}

@Injectable()
export class FindStudentContactsService {
  constructor(@InjectModel(PlatformAccount.name) private readonly model: Model<PlatformAccountDocument>) {}

  async execute(platformId: string, ids: string[]): Promise<Map<string, StudentContact>> {
    const valid = [...new Set(ids)].filter((id) => Types.ObjectId.isValid(id));
    const contacts = new Map<string, StudentContact>();
    if (!valid.length) return contacts;

    const rows = await this.model
      .find({
        _id: { $in: valid.map((id) => new Types.ObjectId(id)) },
        platform: new Types.ObjectId(platformId),
        deleted: false,
        status: PlatformAccountStatus.ACTIVE,
      })
      .select('displayName phone account')
      .populate<{ account: { fullname?: string; email?: string | null } | null }>({
        path: 'account',
        select: 'fullname email',
      })
      .lean();

    for (const row of rows) {
      contacts.set(String(row._id), {
        name: row.displayName || row.account?.fullname || '',
        email: row.account?.email ?? null,
        phone: row.phone ?? null,
      });
    }
    return contacts;
  }

  async activeIds(platformId: string, ids: string[]): Promise<Set<string>> {
    if (!ids.length) return new Set();
    const rows = await this.model
      .find({
        _id: { $in: ids.map((id) => new Types.ObjectId(id)) },
        platform: new Types.ObjectId(platformId),
        deleted: false,
        status: PlatformAccountStatus.ACTIVE,
      })
      .select('_id')
      .lean();
    return new Set(rows.map((row) => String(row._id)));
  }
}
