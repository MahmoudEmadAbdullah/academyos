import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectConnection } from '@nestjs/mongoose';
import { Connection, Types } from 'mongoose';
import { currentStaffScope } from 'src/shared/utils/staff-scope.util';
import { FindEntitledAccountsService } from './find-entitled-accounts.service';
import { CourseAccess, EntitlementScope } from '@academyos/enums';

@Injectable()
export class FindScopedStudentsService {
  constructor(
    private readonly findEntitledAccountsService: FindEntitledAccountsService,
    @InjectConnection() private readonly connection: Connection,
  ) {}

  async ids(platformId: string): Promise<string[] | null> {
    const scope = currentStaffScope();
    if (!scope) return null;
    if (!scope.courseIds.length) return [];

    const platform = new Types.ObjectId(platformId);
    const courses = scope.courseIds.map((id) => new Types.ObjectId(id));
    const [entitled, free] = await Promise.all([
      this.findEntitledAccountsService.execute(platformId),
      this.connection
        .collection('courses')
        .find({ _id: { $in: courses }, platform, access: CourseAccess.FREE, deleted: false }, { projection: { _id: 1 } })
        .toArray(),
    ]);

    const result = new Set(entitled.all);
    for (const course of scope.courseIds) entitled.byCourse.get(course)?.forEach((id) => result.add(id));
    if (free.length) {
      const learners = await this.connection
        .model('LessonProgress')
        .distinct('platformAccount', { platform, course: { $in: free.map((row) => row._id) } });
      for (const id of learners) result.add(String(id));
    }
    return [...result];
  }

  grantVisible(grant: { scope?: string | null; course?: unknown; courses?: unknown[] | null }): boolean {
    const scope = currentStaffScope();
    if (!scope) return true;
    if (grant.scope === EntitlementScope.ALL) return true;
    const courses = [...(grant.courses ?? []), ...(grant.course ? [grant.course] : [])].map(String);
    return courses.some((course) => scope.courseIds.includes(course));
  }

  async groupIds(platformId: string): Promise<string[] | null> {
    const scope = currentStaffScope();
    if (!scope) return null;
    const courses = scope.courseIds.map((id) => new Types.ObjectId(id));
    const groups = await this.connection.model('Entitlement').distinct('group', {
      platform: new Types.ObjectId(platformId),
      group: { $ne: null },
      revokedAt: null,
      $or: [{ scope: EntitlementScope.ALL }, { course: { $in: courses } }, { courses: { $in: courses } }],
    });
    return groups.map(String);
  }

  async assertGroup(platformId: string, groupId: string): Promise<void> {
    const ids = await this.groupIds(platformId);
    if (ids && !ids.includes(String(groupId))) throw new NotFoundException('المجموعة غير موجودة');
  }

  async assert(platformId: string, studentId: string): Promise<void> {
    const ids = await this.ids(platformId);
    if (ids && !ids.includes(String(studentId))) throw new NotFoundException('الطالب غير موجود');
  }
}
