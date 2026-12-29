import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { ScheduleTemplate, ScheduleTemplateDocument } from '../schemas/schedule-template.schema';
import { ScheduleBoard, ScheduleBoardDocument, ScheduleBoardEntry } from '../schemas/schedule-board.schema';
import { Course, CourseDocument } from '../../courses/schemas/course.schema';
import { StudentGroup, StudentGroupDocument } from '../../access/schemas/student-group.schema';
import { pickPublicTerm } from '../utils/schedule-term.util';
import { ManageRoomsService } from './manage-rooms.service';
import { ClassSessionMode, CourseStatus, ScheduleTemplateStatus } from '@academyos/enums';

const MAX_SLOTS = 60;

export interface StoreTimetableSlot {
  weekday: number;
  start: string;
  end: string;
  title: string;
  place: string | null;
  mode: ClassSessionMode;
}

export interface StoreInstructorSlot extends StoreTimetableSlot {
  courseTitle: string | null;
  courseSlug: string | null;
  group: string | null;
}

const cairoToday = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo' }).format(new Date());

const plusMinutes = (time: string, minutes: number) => {
  const [hours, mins] = time.split(':').map(Number);
  const total = Math.min(24 * 60 - 1, hours * 60 + mins + minutes);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
};

@Injectable()
export class FindStoreTimetableService {
  constructor(
    @InjectModel(ScheduleTemplate.name) private readonly templates: Model<ScheduleTemplateDocument>,
    @InjectModel(ScheduleBoard.name) private readonly boards: Model<ScheduleBoardDocument>,
    @InjectModel(Course.name) private readonly courses: Model<CourseDocument>,
    @InjectModel(StudentGroup.name) private readonly groups: Model<StudentGroupDocument>,
    private readonly manageRoomsService: ManageRoomsService,
  ) {}

  private async publishedBoards(platform: Types.ObjectId) {
    const today = cairoToday();
    const rows = await this.boards
      .find({ platform, deleted: false, publishedAt: { $ne: null }, endsOn: { $gte: today } })
      .select('startsOn endsOn publishedEntries')
      .lean()
      .exec();
    const picked = pickPublicTerm(rows, today);
    return picked ? [picked] : [];
  }

  private async roomNames(platform: Types.ObjectId, ids: (Types.ObjectId | null | undefined)[]) {
    const rooms = await this.manageRoomsService.byId(String(platform), ids);
    return (roomId: Types.ObjectId | string | null | undefined, fallback: string | null = null): string | null =>
      (roomId ? rooms.get(String(roomId))?.name : null) ?? fallback;
  }

  async forInstructor(platformId: string, instructorId: string): Promise<StoreInstructorSlot[]> {
    if (!Types.ObjectId.isValid(instructorId)) return [];
    return this.slots(new Types.ObjectId(platformId), (entry) => String(entry.instructor) === instructorId);
  }

  async forCourse(platformId: string, slug: string): Promise<StoreInstructorSlot[]> {
    const platform = new Types.ObjectId(platformId);
    const course = await this.courses.findOne({ platform, slug, status: CourseStatus.PUBLISHED, deleted: false }).select('_id').lean();
    if (!course) return [];
    return this.slots(platform, (entry) => String(entry.course) === String(course._id));
  }

  private async slots(platform: Types.ObjectId, match: (entry: ScheduleBoardEntry) => boolean): Promise<StoreInstructorSlot[]> {
    const boards = await this.publishedBoards(platform);
    const rows = boards.flatMap((board) =>
      (board.publishedEntries ?? []).filter((entry) => !entry.once && match(entry as ScheduleBoardEntry)).map((entry) => ({ board, entry })),
    );
    if (!rows.length) return [];
    const where = await this.roomNames(platform, rows.map(({ entry }) => entry.room));
    const courseIds = [...new Set(rows.map(({ entry }) => entry.course).filter(Boolean).map(String))];
    const groupIds = [...new Set(rows.map(({ entry }) => entry.group).filter(Boolean).map(String))];
    const [courses, groups] = await Promise.all([
      this.courses.find({ platform, _id: { $in: courseIds.map((id) => new Types.ObjectId(id)) }, deleted: false }).select('title slug status').lean(),
      this.groups.find({ platform, _id: { $in: groupIds.map((id) => new Types.ObjectId(id)) } }).select('name').lean(),
    ]);
    const course = new Map<string, { title: string; slug: string; status: CourseStatus }>(
      courses.map((row) => [String(row._id), { title: row.title, slug: row.slug, status: row.status }]),
    );
    const group = new Map<string, string>(groups.map((row) => [String(row._id), row.name]));
    return rows
      .map(({ entry }) => {
        const owner = entry.course ? course.get(String(entry.course)) : null;
        return {
          weekday: entry.weekday,
          start: entry.start,
          end: plusMinutes(entry.start, entry.durationMin),
          title: entry.title,
          place: entry.mode === ClassSessionMode.ONLINE ? null : where(entry.room),
          mode: entry.mode,
          courseTitle: owner?.title ?? null,
          courseSlug: owner && owner.status === CourseStatus.PUBLISHED ? owner.slug : null,
          group: entry.group ? (group.get(String(entry.group)) ?? null) : null,
        };
      })
      .sort((a, b) => ((a.weekday + 1) % 7) - ((b.weekday + 1) % 7) || a.start.localeCompare(b.start))
      .slice(0, MAX_SLOTS);
  }

  async execute(platformId: string): Promise<StoreTimetableSlot[]> {
    const platform = new Types.ObjectId(platformId);
    const rows = await this.templates
      .find({ platform, deleted: false, status: ScheduleTemplateStatus.PUBLISHED, endsOn: { $gte: cairoToday() } })
      .select('title mode place room slots')
      .sort({ createdAt: 1 })
      .lean()
      .exec();
    const boards = await this.publishedBoards(platform);
    const where = await this.roomNames(platform, [
      ...boards.flatMap((board) => (board.publishedEntries ?? []).map((entry) => entry.room)),
      ...rows.map((row) => row.room),
    ]);
    const fromBoards: StoreTimetableSlot[] = boards.flatMap((board) =>
      (board.publishedEntries ?? []).filter((entry) => !entry.once).map((entry) => ({
        weekday: entry.weekday,
        start: entry.start,
        end: plusMinutes(entry.start, entry.durationMin),
        title: entry.title,
        place: entry.mode === ClassSessionMode.ONLINE ? null : where(entry.room),
        mode: entry.mode,
      })),
    );
    if (!rows.length) return fromBoards.slice(0, MAX_SLOTS);

    return [
      ...fromBoards,
      ...rows.flatMap((row) =>
        row.slots.map((slot) => ({
          weekday: slot.weekday,
          start: slot.start,
          end: plusMinutes(slot.start, slot.durationMin),
          title: row.title,
          place: row.mode === ClassSessionMode.ONLINE ? null : where(row.room, row.place ?? null),
          mode: row.mode,
        })),
      ),
    ].slice(0, MAX_SLOTS);
  }
}
