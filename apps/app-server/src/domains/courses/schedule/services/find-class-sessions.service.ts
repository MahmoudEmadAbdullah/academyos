import { courseFilter, currentStaffScope } from 'src/shared/utils/staff-scope.util';
import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { SCHEDULE_MAX_RANGE_DAYS } from 'src/shared/constants';
import {
  PlatformAccount,
  PlatformAccountDocument,
} from 'src/domains/accounts/platform-accounts/schemas/platform-account.schema';
import { FindAccessibleCoursesService } from '../../access/services';
import { Course, CourseDocument } from '../../courses/schemas/course.schema';
import { ClassSession, ClassSessionDocument } from '../schemas/class-session.schema';
import { ScheduleViewer, sessionVisible } from '../utils/session-audience.util';
import { CourseAccess, CourseStatus } from '@academyos/enums';

const refId = (value: unknown): string | null =>
  value ? String((value as { _id?: unknown })._id ?? value) : null;

export function scheduleRange(from: Date, to: Date): { from: Date; to: Date } {
  const start = new Date(from);
  const end = new Date(to);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
    throw new BadRequestException('مدى الجدول غير صحيح');
  }
  if (end.getTime() - start.getTime() > SCHEDULE_MAX_RANGE_DAYS * 86_400_000) {
    throw new BadRequestException(`أقصى مدى للجدول ${SCHEDULE_MAX_RANGE_DAYS} يومًا`);
  }
  return { from: start, to: end };
}

@Injectable()
export class FindClassSessionsService {
  constructor(
    @InjectModel(ClassSession.name) private readonly model: Model<ClassSessionDocument>,
    @InjectModel(Course.name) private readonly courseModel: Model<CourseDocument>,
    @InjectModel(PlatformAccount.name) private readonly accountModel: Model<PlatformAccountDocument>,
    private readonly findAccessibleCoursesService: FindAccessibleCoursesService,
  ) {}

  forPlatform(platformId: string, from: Date, to: Date): Promise<ClassSessionDocument[]> {
    const range = scheduleRange(from, to);
    return this.model
      .find(this.rangeFilter(platformId, range))
      .sort({ startsAt: 1 })
      .populate('course', 'title slug')
      .populate('group', 'name color')
      .populate('instructor', 'name')
      .exec();
  }

  async forStudent(platformId: string, platformAccountId: string, from: Date, to: Date): Promise<ClassSessionDocument[]> {
    const range = scheduleRange(from, to);
    const [sessions, viewer] = await Promise.all([
      this.model
        .find(this.rangeFilter(platformId, range))
        .sort({ startsAt: 1 })
        .populate('course', 'title slug')
        .populate('instructor', 'name')
        .exec(),
      this.viewer(platformId, platformAccountId),
    ]);
    return sessions.filter((session) => sessionVisible({ course: refId(session.course), group: refId(session.group) }, viewer));
  }

  async viewer(platformId: string, platformAccountId: string): Promise<ScheduleViewer> {
    const platform = new Types.ObjectId(platformId);
    const [account, paid, free] = await Promise.all([
      this.accountModel.findOne({ _id: new Types.ObjectId(platformAccountId), platform, deleted: false }).select('groups').lean(),
      this.findAccessibleCoursesService.execute(platformId, platformAccountId),
      this.courseModel
        .find({ platform, status: CourseStatus.PUBLISHED, access: CourseAccess.FREE, deleted: false })
        .select('_id')
        .lean(),
    ]);
    return {
      groups: (account?.groups ?? []).map(String),
      paidCourses: paid.map((row) => String(row.course._id)),
      freeCourses: free.map((row) => String(row._id)),
    };
  }

  private rangeFilter(platformId: string, range: { from: Date; to: Date }) {
    return {
      platform: new Types.ObjectId(platformId),
      deleted: false,
      startsAt: { $lt: range.to, $gte: new Date(range.from.getTime() - 10 * 3_600_000) },
      ...courseFilter(currentStaffScope()),
    };
  }
}
