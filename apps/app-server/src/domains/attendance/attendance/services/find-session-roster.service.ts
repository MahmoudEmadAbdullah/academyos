import { Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { FindEntitledAccountsService, GroupMembershipLogService } from 'src/domains/courses/access/services';
import { Course, CourseDocument } from 'src/domains/courses/courses/schemas/course.schema';
import { PlatformAccount, PlatformAccountDocument } from 'src/domains/accounts/platform-accounts/schemas/platform-account.schema';
import { ClassSessionDocument } from 'src/domains/courses/schedule/schemas/class-session.schema';
import { ATTENDANCE_ROSTER_MAX } from 'src/shared/constants';
import { CourseAccess, PlatformAccountStatus } from '@academyos/enums';

@Injectable()
export class FindSessionRosterService {
  constructor(
    @InjectModel(PlatformAccount.name) private readonly accountModel: Model<PlatformAccountDocument>,
    @InjectModel(Course.name) private readonly courseModel: Model<CourseDocument>,
    private readonly groupMembershipLogService: GroupMembershipLogService,
    private readonly findEntitledAccountsService: FindEntitledAccountsService,
  ) {}

  async execute(session: ClassSessionDocument): Promise<string[]> {
    return (await this.forSessions([session])).get(String(session._id)) ?? [];
  }

  async forSessions(sessions: ClassSessionDocument[]): Promise<Map<string, string[]>> {
    const result = new Map<string, string[]>();
    if (!sessions.length) return result;
    const platform = sessions[0].platform;
    const idOf = (ref: unknown) => (ref ? String((ref as { _id?: Types.ObjectId })._id ?? ref) : null);

    const courseIds = [...new Set(sessions.map((row) => idOf(row.course)).filter(Boolean) as string[])];
    const groupIds = [...new Set(sessions.map((row) => idOf(row.group)).filter(Boolean) as string[])];
    const courses = courseIds.length
      ? await this.courseModel.find({ _id: { $in: courseIds.map((id) => new Types.ObjectId(id)) }, platform }).select('access').lean()
      : [];
    const access = new Map(courses.map((row) => [String(row._id), row.access]));
    const entitled = courses.some((row) => row.access === CourseAccess.PAID) ? await this.findEntitledAccountsService.execute(String(platform)) : null;
    const current = new Map<string, string[]>();
    for (const group of groupIds) {
      current.set(group, (await this.accountModel.find({ platform, deleted: false, groups: new Types.ObjectId(group) }).distinct('_id')).map(String));
    }
    const active = new Set(
      (await this.accountModel.find({ platform, deleted: false, status: PlatformAccountStatus.ACTIVE }).select('_id').limit(ATTENDANCE_ROSTER_MAX * 5).lean()).map((row) =>
        String(row._id),
      ),
    );

    for (const session of sessions) {
      const group = idOf(session.group);
      const course = idOf(session.course);
      if (!group && !course) {
        result.set(String(session._id), []);
        continue;
      }
      if (course && !access.has(course)) {
        result.set(String(session._id), []);
        continue;
      }
      let ids: string[] = group
        ? await this.groupMembershipLogService.membersAt(String(platform), group, session.startsAt, current.get(group) ?? [])
        : [...active];
      ids = ids.filter((id) => active.has(id));
      if (course && access.get(course) === CourseAccess.PAID && entitled) {
        const allowed = new Set([...entitled.all, ...(entitled.byCourse.get(course) ?? [])]);
        ids = ids.filter((id) => allowed.has(id));
      }
      result.set(String(session._id), ids.slice(0, ATTENDANCE_ROSTER_MAX));
    }
    return result;
  }
}
