import { BadRequestException, ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection, InjectModel } from '@nestjs/mongoose';
import { Connection, Model, Types } from 'mongoose';
import { CRM_BUSINESS_HOURS, CRM_SLA_MINUTES } from 'src/shared/constants';
import { cairoDay, startOfCairoDay } from 'src/shared/utils/cairo-day.util';
import { CrmContact, CrmContactDocument } from '../../crm/schemas/crm-contact.schema';
import { CrmRep, CrmRepDocument } from '../../crm/schemas/crm-rep.schema';
import { CrmTask, CrmTaskDocument } from '../../crm/schemas/crm-task.schema';
import { RouteContactService } from '../../crm/services';
import { SUPER_ADMIN_ROLE } from '@academyos/constants';
import { AdminScope } from '@academyos/enums';

export interface CrmRepRow {
  id: string;
  userId: string;
  name: string;
  email: string | null;
  active: boolean;
  weight: number;
  dailyCapacity: number | null;
  awayUntil: Date | null;
  away: boolean;
  openContacts: number;
  assignedToday: number;
  overdueContacts: number;
  overdueTasks: number;
}

export interface CrmCandidate {
  userId: string;
  name: string;
  email: string | null;
}

export interface CrmSettings {
  autoAssign: boolean;
  activeReps: number;
  businessHours: { days: number[]; startHour: number; endHour: number };
  slaMinutes: Record<string, number>;
}

export interface SaveRepInput {
  active?: boolean | null;
  weight?: number | null;
  dailyCapacity?: number | null;
  awayUntil?: Date | null;
}

@Injectable()
export class CrmTeamService {
  constructor(
    @InjectModel(CrmRep.name) private readonly repModel: Model<CrmRepDocument>,
    @InjectModel(CrmContact.name) private readonly contactModel: Model<CrmContactDocument>,
    @InjectModel(CrmTask.name) private readonly taskModel: Model<CrmTaskDocument>,
    @InjectConnection() private readonly connection: Connection,
    private readonly routeContactService: RouteContactService,
  ) {}

  async settings(): Promise<CrmSettings> {
    return {
      autoAssign: this.routeContactService.enabled(),
      activeReps: await this.repModel.countDocuments({ active: true }),
      businessHours: { days: [...CRM_BUSINESS_HOURS.days], startHour: CRM_BUSINESS_HOURS.startHour, endHour: CRM_BUSINESS_HOURS.endHour },
      slaMinutes: { ...CRM_SLA_MINUTES },
    };
  }

  async list(now = new Date()): Promise<CrmRepRow[]> {
    const reps = await this.repModel.find().sort({ active: -1, createdAt: 1 }).lean();
    if (!reps.length) return [];
    const ids = reps.map((rep) => rep.user);
    const since = startOfCairoDay(cairoDay(now));
    const live = { owner: { $in: ids }, archived: false, mergedInto: null };
    const group = (match: Record<string, unknown>, field = '$owner') =>
      this.contactModel.aggregate<{ _id: Types.ObjectId; n: number }>([{ $match: match }, { $group: { _id: field, n: { $sum: 1 } } }]);

    const [users, open, today, overdue, tasks] = await Promise.all([
      this.connection.collection('users').find({ _id: { $in: ids } }, { projection: { fullname: 1, email: 1 } }).toArray(),
      group(live),
      group({ owner: { $in: ids }, assignedAt: { $gte: since } }),
      group({ ...live, $or: [{ firstTouchAt: null, slaDueAt: { $lte: now } }, { waitingSince: { $ne: null }, waitingDueAt: { $lte: now } }] }),
      this.taskModel.aggregate<{ _id: Types.ObjectId; n: number }>([
        { $match: { assignee: { $in: ids }, status: 'open', dueAt: { $lte: now } } },
        { $group: { _id: '$assignee', n: { $sum: 1 } } },
      ]),
    ]);
    const map = (rows: { _id: Types.ObjectId; n: number }[]) => new Map(rows.map((row) => [String(row._id), row.n]));
    const [openBy, todayBy, overdueBy, tasksBy] = [map(open), map(today), map(overdue), map(tasks)];
    const userBy = new Map(users.map((user) => [String(user._id), user]));

    return reps.map((rep) => {
      const key = String(rep.user);
      const user = userBy.get(key);
      return {
        id: String(rep._id),
        userId: key,
        name: String(user?.fullname ?? ''),
        email: (user?.email as string) ?? null,
        active: rep.active,
        weight: rep.weight ?? 1,
        dailyCapacity: rep.dailyCapacity ?? null,
        awayUntil: rep.awayUntil ?? null,
        away: !!rep.awayUntil && rep.awayUntil > now,
        openContacts: openBy.get(key) ?? 0,
        assignedToday: todayBy.get(key) ?? 0,
        overdueContacts: overdueBy.get(key) ?? 0,
        overdueTasks: tasksBy.get(key) ?? 0,
      };
    });
  }

  async candidates(): Promise<CrmCandidate[]> {
    const roles = await this.connection
      .model('AdminRole')
      .collection.find({ $or: [{ name: SUPER_ADMIN_ROLE }, { scopes: AdminScope.CRM_WRITE }] }, { projection: { _id: 1 } })
      .toArray();
    if (!roles.length) return [];
    const taken = (await this.repModel.find().select('user').lean()).map((rep) => rep.user);
    const users = await this.connection
      .collection('users')
      .find({ adminRole: { $in: roles.map((role) => role._id) }, _id: { $nin: taken }, deleted: { $ne: true }, blocked: { $ne: true } }, { projection: { fullname: 1, email: 1 } })
      .sort({ fullname: 1 })
      .limit(200)
      .toArray();
    return users.map((user) => ({ userId: String(user._id), name: String(user.fullname ?? ''), email: (user.email as string) ?? null }));
  }

  async add(actorId: Types.ObjectId, userId: string, input: SaveRepInput): Promise<void> {
    if (!Types.ObjectId.isValid(userId)) throw new BadRequestException('المشرف غير موجود');
    const eligible = (await this.candidates()).some((candidate) => candidate.userId === userId);
    if (!eligible) {
      if (await this.repModel.exists({ user: new Types.ObjectId(userId) })) throw new ConflictException('هذا المشرف عضو في الفريق بالفعل');
      throw new BadRequestException('يجب أن يملك المشرف صلاحية «تسجيل التواصل» في المبيعات أولًا');
    }
    try {
      await this.repModel.create({ user: new Types.ObjectId(userId), addedBy: actorId, ...this.fields(input) });
    } catch (error) {
      if ((error as { code?: number }).code === 11000) throw new ConflictException('هذا المشرف عضو في الفريق بالفعل');
      throw error;
    }
  }

  async update(id: string, input: SaveRepInput): Promise<void> {
    const result = Types.ObjectId.isValid(id) ? await this.repModel.updateOne({ _id: new Types.ObjectId(id) }, { $set: this.fields(input) }) : null;
    if (!result?.matchedCount) throw new NotFoundException('عضو الفريق غير موجود');
  }

  private fields(input: SaveRepInput): Record<string, unknown> {
    const set: Record<string, unknown> = {};
    if (typeof input.active === 'boolean') set.active = input.active;
    if (input.weight !== undefined && input.weight !== null) {
      if (!Number.isInteger(input.weight) || input.weight < 0 || input.weight > 10) throw new BadRequestException('النصيب من ٠ إلى ١٠');
      set.weight = input.weight;
    }
    if (input.dailyCapacity !== undefined) {
      if (input.dailyCapacity !== null && (!Number.isInteger(input.dailyCapacity) || input.dailyCapacity < 1 || input.dailyCapacity > 1000)) {
        throw new BadRequestException('السقف اليومي من ١ إلى ١٠٠٠');
      }
      set.dailyCapacity = input.dailyCapacity;
    }
    if (input.awayUntil !== undefined) {
      const at = input.awayUntil ? new Date(input.awayUntil) : null;
      if (at && Number.isNaN(at.getTime())) throw new BadRequestException('تاريخ العودة غير صالح');
      set.awayUntil = at;
    }
    return set;
  }
}
