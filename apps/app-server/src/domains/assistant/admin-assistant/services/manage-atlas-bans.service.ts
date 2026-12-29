import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AssistantBan, AssistantBanDocument } from '../../assistant/schemas/assistant-ban.schema';
import { AtlasBanKind } from '@academyos/enums';

export interface AtlasBanRow {
  _id: string;
  kind: AtlasBanKind;
  target: string;
  reason: string;
  bannedBy: string;
  createdAt: Date | null;
}

const DUPLICATE_KEY = 11000;
const REASON_MIN = 3;
const REASON_MAX = 200;

const toRow = (row: { _id: unknown; kind: AtlasBanKind; target: unknown; reason: string; bannedBy: unknown; createdAt?: Date }): AtlasBanRow => ({
  _id: String(row._id),
  kind: row.kind,
  target: String(row.target),
  reason: row.reason,
  bannedBy: String(row.bannedBy),
  createdAt: row.createdAt ?? null,
});

@Injectable()
export class ManageAtlasBansService {
  constructor(@InjectModel(AssistantBan.name) private readonly model: Model<AssistantBanDocument>) {}

  async list(): Promise<AtlasBanRow[]> {
    const rows = await this.model.find().sort({ createdAt: -1 }).limit(500).lean();
    return rows.map(toRow);
  }

  async bannedAmong(kind: AtlasBanKind, ids: string[]): Promise<Set<string>> {
    const valid = ids.filter((id) => Types.ObjectId.isValid(id)).map((id) => new Types.ObjectId(id));
    if (!valid.length) return new Set();
    const rows = await this.model.find({ kind, target: { $in: valid } }).select('target').lean();
    return new Set(rows.map((row) => String(row.target)));
  }

  async ban(input: { kind: AtlasBanKind; targetId: string; reason: string; adminId: string }): Promise<AtlasBanRow> {
    if (!Object.values(AtlasBanKind).includes(input.kind)) throw new BadRequestException('نوع الحظر غير معروف');
    if (!Types.ObjectId.isValid(input.targetId)) throw new NotFoundException('الهدف غير موجود');

    const reason = String(input.reason ?? '').trim().slice(0, REASON_MAX);
    if (reason.length < REASON_MIN) throw new BadRequestException('يُرجى كتابة سبب الحظر');
    if (input.kind === AtlasBanKind.USER && input.targetId === input.adminId) throw new BadRequestException('لا يمكنك حظر حسابك');

    try {
      const created = await this.model.create({
        kind: input.kind,
        target: new Types.ObjectId(input.targetId),
        reason,
        bannedBy: new Types.ObjectId(input.adminId),
      });
      return toRow(created.toObject());
    } catch (error) {
      if ((error as { code?: number }).code === DUPLICATE_KEY) throw new ConflictException('هذا الهدف محظور بالفعل');
      throw error;
    }
  }

  async unban(id: string): Promise<void> {
    if (!Types.ObjectId.isValid(id)) throw new NotFoundException('الحظر غير موجود');
    const removed = await this.model.findByIdAndDelete(id);
    if (!removed) throw new NotFoundException('الحظر غير موجود');
  }
}
