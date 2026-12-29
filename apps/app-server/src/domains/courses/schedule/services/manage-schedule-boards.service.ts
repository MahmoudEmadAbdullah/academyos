import { BadRequestException, ConflictException, Injectable, Logger, NotFoundException, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { PlatformAccount, PlatformAccountDocument } from 'src/domains/accounts/platform-accounts/schemas/platform-account.schema';
import { SCHEDULE_BOARD_LIMITS, SCHEDULE_TEMPLATE_LIMITS } from 'src/shared/constants';
import { cairoDay, isDay } from 'src/shared/utils/cairo-day.util';
import { FindStudentGroupService } from '../../access/services/find-student-group.service';
import { FindPlatformCourseService } from '../../courses/services/find-platform-course.service';
import { Instructor, InstructorDocument } from '../../instructors/schemas/instructor.schema';
import { ClassSession, ClassSessionDocument } from '../schemas/class-session.schema';
import { LEGACY_SCHEDULE_BOARD_INDEX, ScheduleBoard, ScheduleBoardDocument, ScheduleBoardEntry } from '../schemas/schedule-board.schema';
import {
  BoardEntryLike,
  BoardIssue,
  BoardSettings,
  blocking,
  entryIssues,
  settingsError,
  suggestSlots,
} from '../utils/board.util';
import { noteAudit } from 'src/shared/utils/audit-note.util';
import { ManageRoomsService } from './manage-rooms.service';
import { findConflicts, isTime, planSessions, weekdayOf } from '../utils/schedule-plan.util';
import { academicYearOf, academicYearRange, pickDefaultTerm, termState, termsCompete, termsOverlap } from '../utils/schedule-term.util';
import { CLASS_SESSION_LIMITS } from '@academyos/constants';
import {
  ClassSessionMode,
  ClassSessionStatus,
  ScheduleBoardColorBy,
  ScheduleBoardStatus,
} from '@academyos/enums';

export interface BoardEntryInput {
  weekday: number;
  start: string;
  durationMin: number;
  mode: ClassSessionMode;
  room?: string | null;
  url?: string | null;
  course?: string | null;
  instructor?: string | null;
  group?: string | null;
  title?: string | null;
  notes?: string | null;
  once?: string | null;
}

export interface BoardSettingsInput {
  name?: string | null;
  settings?: BoardSettings;
  colorBy?: ScheduleBoardColorBy;
  startsOn?: string | null;
  endsOn?: string | null;
  holidays?: string[] | null;
  remind?: boolean;
  demand?: { course: string; group?: string | null; sessions: number }[] | null;
}

export interface NewTermInput {
  name: string;
  startsOn: string;
  endsOn: string;
  copyFrom?: string | null;
}

export interface ScheduleTermSummary {
  board: ScheduleBoardDocument;
  entries: number;
  instructors: number;
  sessions: number;
  held: number;
}

interface Candidate {
  entry: BoardEntryLike;
  fields: Omit<ScheduleBoardEntry, '_id'>;
  context: { roomCapacity: number | null; groupSize: number | null };
}

const DAY_MS = 86_400_000;
const occurrenceOf = (day: string, entry: string) => `${day}#${entry}`;

@Injectable()
export class ManageScheduleBoardsService implements OnModuleInit {
  private readonly logger = new Logger(ManageScheduleBoardsService.name);

  constructor(
    @InjectModel(ScheduleBoard.name) private readonly model: Model<ScheduleBoardDocument>,
    @InjectModel(ClassSession.name) private readonly sessionModel: Model<ClassSessionDocument>,
    @InjectModel(Instructor.name) private readonly instructorModel: Model<InstructorDocument>,
    @InjectModel(PlatformAccount.name) private readonly accountModel: Model<PlatformAccountDocument>,
    private readonly findPlatformCourseService: FindPlatformCourseService,
    private readonly findStudentGroupService: FindStudentGroupService,
    private readonly manageRoomsService: ManageRoomsService,
  ) {}

  async onModuleInit() {
    try {
      const indexes = await this.model.collection.indexes();
      if (indexes.some((row) => row.name === LEGACY_SCHEDULE_BOARD_INDEX && row.unique)) {
        await this.model.collection.dropIndex(LEGACY_SCHEDULE_BOARD_INDEX);
        this.logger.log('اتشال فهرس اللوحة الفريد القديم — المنصّة بقى لها ترمات');
      }
    } catch (error) {
      this.logger.warn(`فحص فهرس اللوحة القديم وقع: ${(error as Error).message}`);
    }
  }

  list(platformId: string): Promise<ScheduleBoardDocument[]> {
    return this.model.find({ platform: new Types.ObjectId(platformId), deleted: false }).sort({ createdAt: 1 }).exec();
  }

  async open(platformId: string, userId: string, boardId?: string | null): Promise<ScheduleBoardDocument> {
    const platform = new Types.ObjectId(platformId);
    if (boardId) return this.find(platformId, boardId);
    const terms = await this.model.find({ platform, deleted: false });
    const picked = pickDefaultTerm(terms, cairoDay(new Date()));
    if (picked) return picked;
    return this.model.create({ platform, createdBy: new Types.ObjectId(userId) });
  }

  async terms(platformId: string, filter: { year?: string | null }): Promise<ScheduleTermSummary[]> {
    const platform = new Types.ObjectId(platformId);
    const where: Record<string, unknown> = { platform, deleted: false };
    if (filter.year) {
      const range = academicYearRange(filter.year);
      if (!range) throw new BadRequestException('السنة الدراسية غير صالحة');
      where.startsOn = { $gte: range.from, $lte: range.to };
    }
    const boards = await this.model.find(where).select('-publishedEntries -demand').exec();
    if (!boards.length) return [];
    const now = new Date();
    const counts = await this.sessionModel.aggregate<{ _id: Types.ObjectId; sessions: number; held: number }>([
      { $match: { platform, board: { $in: boards.map((row) => row._id) }, deleted: false, status: { $ne: ClassSessionStatus.CANCELLED } } },
      { $group: { _id: '$board', sessions: { $sum: 1 }, held: { $sum: { $cond: [{ $lt: ['$startsAt', now] }, 1, 0] } } } },
    ]);
    const byBoard = new Map(counts.map((row) => [String(row._id), row]));
    return boards.map((board) => ({
      board,
      entries: board.entries.length,
      instructors: new Set(board.entries.map((row) => row.instructor).filter(Boolean).map(String)).size,
      sessions: byBoard.get(String(board._id))?.sessions ?? 0,
      held: byBoard.get(String(board._id))?.held ?? 0,
    }));
  }

  async termYears(platformId: string): Promise<string[]> {
    const days = await this.model.distinct('startsOn', { platform: new Types.ObjectId(platformId), deleted: false, startsOn: { $ne: null } });
    return [...new Set((days as string[]).map(academicYearOf).filter(Boolean) as string[])].sort().reverse();
  }

  async createTerm(platformId: string, userId: string, input: NewTermInput): Promise<ScheduleBoardDocument> {
    const platform = new Types.ObjectId(platformId);
    const name = this.termName(input.name);
    if (!name) throw new BadRequestException('يُرجى كتابة اسم الترم');
    this.assertTermDates(input.startsOn, input.endsOn);
    if (input.endsOn < cairoDay(new Date())) throw new BadRequestException('نهاية الترم في وقت مضى');
    const siblings = await this.model.find({ platform, deleted: false }).select('name startsOn endsOn').lean();
    if (siblings.length >= SCHEDULE_BOARD_LIMITS.terms) throw new BadRequestException(`${SCHEDULE_BOARD_LIMITS.terms} ترمًا بحدّ أقصى للمنصّة`);
    this.assertNoOverlap(siblings, { startsOn: input.startsOn, endsOn: input.endsOn });

    let copied: Partial<ScheduleBoard> = {};
    if (input.copyFrom) {
      const source = await this.find(platformId, input.copyFrom);
      copied = {
        settings: source.settings,
        colorBy: source.colorBy,
        remind: source.remind,
        demand: source.demand,
        entries: source.entries
          .filter((row) => !row.once)
          .map((row) => ({ ...(row as unknown as { toObject(): ScheduleBoardEntry }).toObject(), _id: new Types.ObjectId() })),
      };
    }
    return this.model.create({
      ...copied,
      platform,
      name,
      startsOn: input.startsOn,
      endsOn: input.endsOn,
      createdBy: new Types.ObjectId(userId),
    });
  }

  async deleteTerm(platformId: string, id: string): Promise<void> {
    const board = await this.find(platformId, id);
    if (board.version > 0) throw new BadRequestException('لا يمكن حذف جدول سبق نشره — يبقى في سجلّ الجداول');
    await this.model.updateOne({ _id: board._id, version: 0 }, { $set: { deleted: true } });
  }

  async find(platformId: string, id: string): Promise<ScheduleBoardDocument> {
    const board = Types.ObjectId.isValid(id)
      ? await this.model.findOne({ _id: new Types.ObjectId(id), platform: new Types.ObjectId(platformId), deleted: false })
      : null;
    if (!board) throw new NotFoundException('لوحة الجدول غير موجودة');
    return board;
  }

  async saveSettings(platformId: string, id: string, revision: number, input: BoardSettingsInput): Promise<ScheduleBoardDocument> {
    const board = await this.find(platformId, id);
    const set: Record<string, unknown> = {};
    if (input.name !== undefined && input.name !== null) {
      const name = this.termName(input.name);
      if (!name) throw new BadRequestException('يُرجى كتابة اسم الترم');
      set.name = name;
    }
    const onlyName = Object.keys(input).every((key) => key === 'name' || (input as Record<string, unknown>)[key] === undefined);
    if (!onlyName) this.assertEditable(board);
    if (input.settings) {
      const settings: BoardSettings = {
        workDays: [...new Set(input.settings.workDays)].sort(),
        dayStart: input.settings.dayStart,
        dayEnd: input.settings.dayEnd,
        step: input.settings.step,
        defaultDurationMin: input.settings.defaultDurationMin,
        gapMin: input.settings.gapMin,
        breaks: input.settings.breaks.map((row) => ({ start: row.start, end: row.end })),
      };
      const error = settingsError(settings);
      if (error) throw new BadRequestException(SETTINGS_ERRORS[error]);
      set.settings = settings;
    }
    if (input.colorBy) set.colorBy = input.colorBy;
    if (input.startsOn !== undefined || input.endsOn !== undefined) {
      const startsOn = input.startsOn ?? board.startsOn;
      const endsOn = input.endsOn ?? board.endsOn;
      if (startsOn && endsOn) {
        this.assertTermDates(startsOn, endsOn);
        const siblings = await this.model
          .find({ platform: board.platform, deleted: false, _id: { $ne: board._id } })
          .select('name startsOn endsOn')
          .lean();
        this.assertNoOverlap(siblings, { startsOn, endsOn });
      }
      set.startsOn = startsOn;
      set.endsOn = endsOn;
    }
    if (input.holidays) {
      const holidays = [...new Set(input.holidays.filter(isDay))].sort();
      if (holidays.length > SCHEDULE_TEMPLATE_LIMITS.holidays) throw new BadRequestException('عدد العطلات أكبر من المسموح');
      set.holidays = holidays;
    }
    if (input.remind !== undefined) set.remind = input.remind;
    if (input.demand) {
      if (input.demand.length > SCHEDULE_BOARD_LIMITS.demand) throw new BadRequestException('عدد صفوف المطلوب أسبوعيًّا أكبر من المسموح');
      const seen = new Set<string>();
      const rows: { course: Types.ObjectId; group: Types.ObjectId | null; sessions: number }[] = [];
      for (const row of input.demand) {
        const sessions = Math.floor(row.sessions);
        if (!(sessions >= 1 && sessions <= SCHEDULE_BOARD_LIMITS.demandSessions)) throw new BadRequestException('عدد الحصص المطلوبة في الأسبوع غير صالح');
        const course = await this.findPlatformCourseService.execute(platformId, row.course);
        const group = row.group ? await this.findStudentGroupService.execute(platformId, row.group) : null;
        const key = `${course._id}:${group?._id ?? ''}`;
        if (seen.has(key)) continue;
        seen.add(key);
        rows.push({ course: course._id as Types.ObjectId, group: group ? (group._id as Types.ObjectId) : null, sessions });
      }
      set.demand = rows;
    }
    return this.write(board, revision, { $set: { ...set, dirty: true } });
  }

  async check(platformId: string, id: string, entryId: string | null, input: BoardEntryInput) {
    const board = await this.find(platformId, id);
    const candidate = await this.candidate(platformId, board, entryId, input);
    return this.evaluate(platformId, board, candidate);
  }

  async saveEntry(platformId: string, id: string, revision: number, entryId: string | null, input: BoardEntryInput) {
    const board = await this.find(platformId, id);
    this.assertEditable(board);
    if (!entryId && board.entries.length >= SCHEDULE_BOARD_LIMITS.entries) {
      throw new BadRequestException(`${SCHEDULE_BOARD_LIMITS.entries} حصّة أسبوعية بحدّ أقصى في اللوحة`);
    }
    if (entryId && !board.entries.some((row) => String(row._id) === entryId)) throw new NotFoundException('الحصّة غير موجودة في اللوحة');

    const candidate = await this.candidate(platformId, board, entryId, input);
    const result = await this.evaluate(platformId, board, candidate);
    if (blocking(result.issues).length) {
      throw new BadRequestException({
        code: 'SCHEDULE_CONFLICT',
        message: 'لا يمكن وضع الحصّة في هذا المكان',
        details: { issues: result.issues, suggestions: result.suggestions },
      });
    }

    const update: Record<string, unknown> = entryId
      ? { $set: { ...Object.fromEntries(Object.entries(candidate.fields).map(([key, value]) => [`entries.$[e].${key}`, value])), dirty: true } }
      : { $push: { entries: { _id: new Types.ObjectId(), ...candidate.fields } }, $set: { dirty: true } };
    const saved = await this.write(board, revision, update, entryId);
    await this.noteEntry(board, entryId, candidate.fields);
    return { board: saved, warnings: result.issues };
  }

  private async noteEntry(board: ScheduleBoardDocument, entryId: string | null, next: Omit<ScheduleBoardEntry, '_id'>): Promise<void> {
    const before = entryId ? board.entries.find((row) => String(row._id) === entryId) : null;
    const subject = next.title || before?.title || null;
    if (!before) {
      noteAudit({ subject, context: board.name || null });
      return;
    }
    const rooms = await this.manageRoomsService.byId(String(board.platform), [before.room, next.room]);
    const roomName = (id: Types.ObjectId | null | undefined) => (id ? (rooms.get(String(id))?.name ?? null) : 'online');
    noteAudit({
      subject,
      context: board.name || null,
      changes: [
        { field: 'weekday', before: String(before.weekday), after: String(next.weekday) },
        { field: 'start', before: before.start, after: next.start },
        { field: 'durationMin', before: String(before.durationMin), after: String(next.durationMin) },
        { field: 'room', before: roomName(before.room), after: roomName(next.room) },
      ],
    });
  }

  async deleteEntry(platformId: string, id: string, revision: number, entryId: string): Promise<ScheduleBoardDocument> {
    const board = await this.find(platformId, id);
    this.assertEditable(board);
    if (!Types.ObjectId.isValid(entryId)) throw new NotFoundException('الحصّة غير موجودة في اللوحة');
    const saved = await this.write(board, revision, { $pull: { entries: { _id: new Types.ObjectId(entryId) } }, $set: { dirty: true } });
    noteAudit({ subject: board.entries.find((row) => String(row._id) === entryId)?.title ?? null, context: board.name || null });
    return saved;
  }

  async problems(platformId: string, board: ScheduleBoardDocument): Promise<{ entry: string; issues: BoardIssue[] }[]> {
    const others = await this.otherBoardsEntries(platformId, board);
    const mine = board.entries.map((row) => this.like(row));
    const capacities = await this.roomCapacities(board);
    const sizes = await this.groupSizes(platformId, board.entries.map((row) => row.group).filter(Boolean) as Types.ObjectId[]);
    return board.entries
      .map((row, index) => ({
        entry: String(row._id),
        issues: entryIssues(mine[index], [...mine, ...others], board.settings, {
          roomCapacity: row.room ? (capacities.get(String(row.room)) ?? null) : null,
          groupSize: row.group ? (sizes.get(String(row.group)) ?? null) : null,
        }),
      }))
      .filter((row) => row.issues.length);
  }

  async publish(platformId: string, id: string, revision: number, from?: Date | null) {
    const board = await this.find(platformId, id);
    this.assertEditable(board);
    if (board.revision !== revision) throw this.stale();
    if (!board.startsOn || !board.endsOn) throw new BadRequestException('يُرجى تحديد بداية الترم ونهايته قبل النشر');
    if (board.endsOn < cairoDay(new Date())) throw new BadRequestException('نهاية الفترة في وقت مضى');
    if (!board.entries.length && !board.version) throw new BadRequestException('يُرجى إضافة حصّة واحدة على الأقل');
    const broken = (await this.problems(platformId, board)).filter((row) => blocking(row.issues).length);
    if (broken.length) {
      throw new BadRequestException({
        code: 'SCHEDULE_CONFLICT',
        message: `يوجد ${broken.length} حصّة بها تعارض — يُرجى حلّها قبل النشر`,
        details: { entries: broken.map((row) => row.entry) },
      });
    }

    const platform = board.platform;
    const now = new Date();
    const start = from && from.getTime() > now.getTime() ? from : now;
    const kept = await this.sessionModel
      .find({ platform, board: board._id, deleted: false, startsAt: { $gte: new Date(start.getTime() - DAY_MS) }, $or: [{ exception: true }, { status: ClassSessionStatus.CANCELLED }] })
      .select('occurrence')
      .lean();
    const skip = new Set(kept.map((row) => row.occurrence).filter(Boolean));

    const roomInfo = await this.manageRoomsService.byId(String(platform), board.entries.map((row) => row.room));
    const planned = board.entries.flatMap((entry) =>
      planSessions({
        startsOn: entry.once ?? board.startsOn!,
        endsOn: entry.once ?? board.endsOn!,
        slots: [{ weekday: entry.weekday, start: entry.start, durationMin: entry.durationMin }],
        holidays: entry.once ? [] : board.holidays,
        from: start,
        max: SCHEDULE_TEMPLATE_LIMITS.maxSessions,
      })
        .filter((row) => !skip.has(occurrenceOf(row.day, String(entry._id))))
        .map((row) => ({ entry, row })),
    );

    const rooms = [...new Set(board.entries.map((row) => row.room).filter(Boolean).map(String))];
    if (rooms.length && planned.length) {
      const first = Math.min(...planned.map(({ row }) => row.startsAt.getTime()));
      const last = Math.max(...planned.map(({ row }) => row.startsAt.getTime()));
      const outside = await this.sessionModel
        .find({
          platform,
          deleted: false,
          status: { $ne: ClassSessionStatus.CANCELLED },
          room: { $in: rooms.map((value) => new Types.ObjectId(value)) },
          $or: [{ board: { $ne: board._id } }, { exception: true }],
          startsAt: { $gte: new Date(first - CLASS_SESSION_LIMITS.maxDurationMin * 60_000), $lte: new Date(last + DAY_MS) },
        })
        .select('title startsAt durationMin room group course')
        .lean();
      const busy = rooms.flatMap((room) =>
        findConflicts(
          planned.filter(({ entry }) => String(entry.room) === room).map(({ row }) => row),
          outside
            .filter((row) => String(row.room) === room)
            .map((row) => ({ _id: String(row._id), title: row.title, startsAt: row.startsAt, durationMin: row.durationMin, room, group: null, course: null })),
          { room, group: null, course: null },
        ),
      );
      if (busy.length) {
        throw new BadRequestException({
          code: 'SCHEDULE_ROOM_BUSY',
          message: `القاعة مشغولة في ${busy.length} موعد بحصص من خارج اللوحة — يُرجى مراجعتها`,
          details: { conflicts: busy.slice(0, 20).map((row) => ({ startsAt: row.startsAt, title: row.session.title })) },
        });
      }
    }

    const version = board.version + 1;
    const removed = await this.sessionModel.updateMany(
      { platform, board: board._id, exception: false, status: ClassSessionStatus.SCHEDULED, deleted: false, startsAt: { $gte: start } },
      { $set: { deleted: true } },
    );
    if (planned.length) {
      await this.sessionModel.insertMany(
        planned.map(({ entry, row }) => ({
          platform,
          title: entry.title,
          notes: entry.notes,
          course: entry.course,
          group: entry.group,
          instructor: entry.instructor,
          mode: entry.mode,
          url: entry.mode === ClassSessionMode.ONLINE ? entry.url : null,
          place: entry.mode === ClassSessionMode.IN_PERSON && entry.room ? (roomInfo.get(String(entry.room))?.name ?? null) : null,
          room: entry.room,
          remind: board.remind,
          board: board._id,
          templateVersion: version,
          series: `${board._id}:${entry._id}`,
          occurrence: occurrenceOf(row.day, String(entry._id)),
          startsAt: row.startsAt,
          durationMin: row.durationMin,
          createdBy: board.createdBy,
        })),
      );
    }
    const saved = await this.write(board, revision, {
      $set: { status: ScheduleBoardStatus.PUBLISHED, version, publishedAt: new Date(), dirty: false, publishedEntries: board.entries },
    });
    return { board: saved, created: planned.length, removed: removed.modifiedCount };
  }

  private async write(board: ScheduleBoardDocument, revision: number, update: Record<string, unknown>, entryId?: string | null) {
    const saved = await this.model.findOneAndUpdate(
      { _id: board._id, revision },
      { ...update, $inc: { revision: 1 } },
      { new: true, ...(entryId ? { arrayFilters: [{ 'e._id': new Types.ObjectId(entryId) }] } : {}) },
    );
    if (!saved) throw this.stale();
    return saved;
  }

  private assertEditable(board: ScheduleBoardDocument) {
    if (termState(board, cairoDay(new Date())) === 'ended') {
      throw new BadRequestException({ code: 'SCHEDULE_TERM_ENDED', message: 'انتهى هذا الترم — يمكنك بدء ترم جديد منه' });
    }
  }

  private termName(value: string | null | undefined): string {
    return (value ?? '').trim().replace(/\s+/g, ' ').slice(0, SCHEDULE_BOARD_LIMITS.name);
  }

  private assertTermDates(startsOn: string, endsOn: string) {
    if (!isDay(startsOn) || !isDay(endsOn) || endsOn < startsOn) throw new BadRequestException('يُرجى تحديد بداية الفترة ونهايتها');
    if ((Date.parse(`${endsOn}T00:00:00Z`) - Date.parse(`${startsOn}T00:00:00Z`)) / DAY_MS > SCHEDULE_TEMPLATE_LIMITS.maxDays) {
      throw new BadRequestException('أقصى مدّة للجدول سنة واحدة');
    }
  }

  private assertNoOverlap(siblings: { name?: string; startsOn: string | null; endsOn: string | null }[], term: { startsOn: string; endsOn: string }) {
    const clash = siblings.find((row) => termsOverlap(row, term));
    if (clash) {
      throw new BadRequestException({
        code: 'SCHEDULE_TERM_OVERLAP',
        message: 'فترة الترم تتداخل مع ترم آخر',
        details: { name: clash.name ?? '', startsOn: clash.startsOn, endsOn: clash.endsOn },
      });
    }
  }

  private stale() {
    return new ConflictException({ code: 'SCHEDULE_BOARD_STALE', message: 'عدّل شخص آخر الجدول للتوّ — يُرجى إعادة التحميل' });
  }

  private like(row: ScheduleBoardEntry): BoardEntryLike {
    return {
      id: String(row._id),
      weekday: row.weekday,
      start: row.start,
      durationMin: row.durationMin,
      room: row.room ? String(row.room) : null,
      instructor: row.instructor ? String(row.instructor) : null,
      group: row.group ? String(row.group) : null,
      title: row.title,
      once: row.once ?? null,
    };
  }

  private async otherBoardsEntries(platformId: string, board: ScheduleBoardDocument): Promise<BoardEntryLike[]> {
    const today = cairoDay(new Date());
    const others = (await this.model.find({ platform: new Types.ObjectId(platformId), deleted: false, _id: { $ne: board._id } }).lean()).filter((other) =>
      termsCompete(board, other, today),
    );
    return others.flatMap((other) => other.entries.map((row) => this.like(row as ScheduleBoardEntry)));
  }

  private async roomCapacities(board: ScheduleBoardDocument): Promise<Map<string, number | null>> {
    const rooms = await this.manageRoomsService.byId(String(board.platform), board.entries.map((row) => row.room));
    return new Map([...rooms].map(([id, row]) => [id, row.capacity]));
  }

  private async groupSizes(platformId: string, groups: Types.ObjectId[]): Promise<Map<string, number>> {
    if (!groups.length) return new Map();
    const rows = await this.accountModel.aggregate<{ _id: Types.ObjectId; count: number }>([
      { $match: { platform: new Types.ObjectId(platformId), deleted: false, groups: { $in: groups } } },
      { $unwind: '$groups' },
      { $match: { groups: { $in: groups } } },
      { $group: { _id: '$groups', count: { $sum: 1 } } },
    ]);
    return new Map(rows.map((row) => [String(row._id), row.count]));
  }

  private async candidate(platformId: string, board: ScheduleBoardDocument, entryId: string | null, input: BoardEntryInput): Promise<Candidate> {
    const once = input.once ? input.once : null;
    if (once) {
      if (!isDay(once) || once < cairoDay(new Date())) throw new BadRequestException('يُرجى اختيار تاريخ الحصّة من اليوم فصاعدًا');
      input = { ...input, weekday: weekdayOf(once) };
    }
    if (!Number.isInteger(input.weekday) || input.weekday < 0 || input.weekday > 6 || !isTime(input.start)) {
      throw new BadRequestException('يُرجى اختيار اليوم والساعة');
    }
    const duration = Math.floor(input.durationMin);
    if (!(duration >= CLASS_SESSION_LIMITS.minDurationMin && duration <= CLASS_SESSION_LIMITS.maxDurationMin)) {
      throw new BadRequestException('مدّة الحصّة من ربع ساعة إلى عشر ساعات');
    }

    const course = input.course ? await this.findPlatformCourseService.execute(platformId, input.course) : null;
    const group = input.group ? await this.findStudentGroupService.execute(platformId, input.group) : null;

    const courseInstructors = ((course as unknown as { instructors?: Types.ObjectId[] })?.instructors ?? []).map(String);
    let instructor: Types.ObjectId | null = null;
    if (courseInstructors.length) {
      instructor = new Types.ObjectId(courseInstructors[0]);
    } else if (input.instructor) {
      const found = Types.ObjectId.isValid(input.instructor)
        ? await this.instructorModel.findOne({ _id: new Types.ObjectId(input.instructor), platform: new Types.ObjectId(platformId), deleted: false }).select('_id')
        : null;
      if (!found) throw new NotFoundException('المدرّس غير موجود');
      instructor = found._id as Types.ObjectId;
    }

    let room: Types.ObjectId | null = null;
    let url: string | null = null;
    let roomCapacity: number | null = null;
    if (input.mode === ClassSessionMode.IN_PERSON) {
      if (!input.room) throw new BadRequestException('يُرجى اختيار القاعة');
      const found = (await this.manageRoomsService.byId(platformId)).get(input.room);
      if (!found) throw new BadRequestException('يُرجى اختيار القاعة');
      room = new Types.ObjectId(input.room);
      roomCapacity = found.capacity;
    } else if (input.mode === ClassSessionMode.ONLINE) {
      url = (input.url ?? '').trim();
      if (!url || url.length > CLASS_SESSION_LIMITS.url || !/^https?:\/\/[^\s]+$/i.test(url)) {
        throw new BadRequestException('يُرجى إدخال رابط صحيح للحصّة يبدأ بـ https://');
      }
    } else {
      throw new BadRequestException('يُرجى اختيار نوع الحصّة');
    }

    const fallback = [course?.title, group?.name].filter(Boolean).join(' — ');
    const title = ((input.title ?? '').trim() || fallback).slice(0, CLASS_SESSION_LIMITS.title);
    if (!title) throw new BadRequestException('يُرجى اختيار الكورس أو كتابة عنوان للحصّة');
    const groupSize = group ? ((await this.groupSizes(platformId, [group._id as Types.ObjectId])).get(String(group._id)) ?? 0) : null;

    const fields = {
      weekday: input.weekday,
      start: input.start,
      durationMin: duration,
      mode: input.mode,
      room,
      url,
      course: course ? (course._id as Types.ObjectId) : null,
      instructor,
      group: group ? (group._id as Types.ObjectId) : null,
      title,
      notes: (input.notes ?? '').trim().slice(0, CLASS_SESSION_LIMITS.notes),
      once,
    };
    return {
      fields,
      context: { roomCapacity, groupSize },
      entry: {
        id: entryId,
        weekday: fields.weekday,
        start: fields.start,
        durationMin: fields.durationMin,
        room: room ? String(room) : null,
        instructor: instructor ? String(instructor) : null,
        group: fields.group ? String(fields.group) : null,
        title,
        once,
      },
    };
  }

  private async evaluate(platformId: string, board: ScheduleBoardDocument, candidate: Candidate) {
    const others = [...board.entries.map((row) => this.like(row)), ...(await this.otherBoardsEntries(platformId, board))];
    const issues = entryIssues(candidate.entry, others, board.settings, candidate.context);
    let suggestions: { weekday: number; start: string; room: string | null }[] = [];
    if (blocking(issues).length) {
      const rooms = candidate.entry.room ? [...(await this.manageRoomsService.byId(platformId)).keys()] : [null];
      suggestions = suggestSlots(candidate.entry, others, board.settings, rooms.length ? rooms : [null]);
    }
    return { issues, suggestions };
  }
}

const SETTINGS_ERRORS: Record<string, string> = {
  days: 'يُرجى اختيار يوم عمل واحد على الأقل',
  hours: 'يُرجى ضبط بداية اليوم ونهايته بفارق ساعة على الأقل',
  step: 'تجزئة الجدول غير مدعومة',
  gap: 'الفاصل بين الحصص غير مدعوم',
  duration: 'المدّة الافتراضية يجب أن تكون من مضاعفات التجزئة',
  breaks: 'يُرجى ضبط الاستراحات داخل ساعات العمل (أربع بحدّ أقصى)',
};
