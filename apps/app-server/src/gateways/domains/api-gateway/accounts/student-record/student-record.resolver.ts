import { NotFoundException, UseGuards } from '@nestjs/common';
import { Args, ID, Query, Resolver } from '@nestjs/graphql';
import { FindPlatformAccountService } from 'src/domains/accounts/platform-accounts/services/find-platform-account.service';
import { FindStudentAttendanceService } from 'src/domains/attendance/attendance/services';
import { FindScopedStudentsService } from 'src/domains/courses/access/services';
import { FindStudentLessonsService } from 'src/domains/courses/progress/services';
import { FindPlatformInstructorsService } from 'src/domains/courses/instructors/services';
import { ResolveMediaUrlsService } from 'src/domains/themes/render/services';
import { FindStudentExamsService } from 'src/domains/exams/attempts/services';
import { FindPlatformAccountNamesService } from 'src/domains/accounts/platform-accounts/services/find-platform-account-names.service';
import { FindUserNamesService } from 'src/domains/users/users/services/find-user-names.service';
import { PlatformDocument } from 'src/domains/platforms/platforms/schemas/platform.schema';
import { CourseScoped, CurrentPlatform, RequirePlatformAction } from 'src/gateways/shared/decorators';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { PlatformAccessGuard } from 'src/gateways/shared/guards/platform-access.guard';
import { currentStaffScope, inScope } from 'src/shared/utils/staff-scope.util';
import { studentStanding } from 'src/shared/utils/student-standing.util';
import { toStoreExam } from '../../exams/models/exam.mappers';
import { ApiRecordAssessment, ApiStudentRecordResponse } from './student-record.models';
import { AttemptStatus, ExamKind, ExamStatus, PlatformAction } from '@academyos/enums';

const MAX_ASSESSMENTS = 40;

@Resolver()
export class StudentRecordResolver {
  constructor(
    private readonly findPlatformAccountService: FindPlatformAccountService,
    private readonly findScopedStudentsService: FindScopedStudentsService,
    private readonly findStudentAttendanceService: FindStudentAttendanceService,
    private readonly findStudentLessonsService: FindStudentLessonsService,
    private readonly findStudentExamsService: FindStudentExamsService,
    private readonly findUserNamesService: FindUserNamesService,
    private readonly findPlatformAccountNamesService: FindPlatformAccountNamesService,
    private readonly findPlatformInstructorsService: FindPlatformInstructorsService,
    private readonly resolveMediaUrlsService: ResolveMediaUrlsService,
  ) {}

  @UseGuards(GqlAuthGuard, PlatformAccessGuard)
  @RequirePlatformAction(PlatformAction.PLATFORM_STUDENTS_READ)
  @CourseScoped('assert الطالب، والحصص والكورسات بـcourseFilter، والامتحانات بـinScope')
  @Query(() => ApiStudentRecordResponse, { name: 'studentRecord', description: 'ملف الطالب الكامل للإدارة مع الترتيب' })
  async studentRecord(
    @Args('student', { type: () => ID }) id: string,
    @CurrentPlatform() platform: PlatformDocument,
  ): Promise<ApiStudentRecordResponse> {
    const platformId = String(platform._id);
    const student = await this.findPlatformAccountService.byId(platformId, id);
    if (!student) throw new NotFoundException('الطالب غير موجود');
    await this.findScopedStudentsService.assert(platformId, String(student._id));
    const accountId = String(student._id);

    const [attendance, courses, examRows] = await Promise.all([
      this.findStudentAttendanceService.execute(platformId, accountId),
      this.findStudentLessonsService.execute(platformId, accountId),
      this.findStudentExamsService.execute(platformId, accountId, null),
    ]);
    const teachers = await this.findPlatformInstructorsService.forCourses(platformId, courses.map((row) => row.course));
    const photos = await this.resolveMediaUrlsService.execute([...teachers.values()].flat().map((row) => row.photo));
    const photoOf = new Map([...teachers.values()].flat().map((row, index) => [row, photos[index] ?? null]));
    const withTeachers = courses.map((row) => ({
      ...row,
      instructors: (teachers.get(row.course) ?? []).map((person) => ({
        name: person.name,
        photoUrl: person.photo?.startsWith('media://') && photoOf.get(person) !== person.photo ? photoOf.get(person) ?? null : null,
      })),
    }));
    const [names, studentNames] = await Promise.all([
      this.findUserNamesService.execute(attendance.edits.map((edit) => edit.by)),
      this.findPlatformAccountNamesService.execute(platformId, [accountId]),
    ]);

    const now = new Date();
    const scope = currentStaffScope();
    const assessments: ApiRecordAssessment[] = examRows
      .filter((row) => row.exam.status !== ExamStatus.DRAFT && inScope(scope, row.exam.course))
      .map((row) => {
        const store = toStoreExam({ exam: row.exam, attempt: row.attempt, form: null }, now);
        const attempt = row.attempt;
        const closed = store.closed;
        const state = attempt
          ? attempt.status === AttemptStatus.IN_PROGRESS
            ? 'in_progress'
            : attempt.status === AttemptStatus.GRADED
              ? 'graded'
              : 'submitted'
          : closed
            ? 'missed'
            : 'not_started';
        return {
          exam: String(row.exam._id),
          title: row.exam.title,
          homework: row.exam.kind === ExamKind.HOMEWORK,
          state,
          status: attempt?.status ?? null,
          score: attempt && attempt.status !== AttemptStatus.IN_PROGRESS ? (attempt.score ?? null) : null,
          maxScore: attempt?.maxScore ?? null,
          released: store.result !== null,
          submittedAt: attempt?.submittedAt ?? null,
          closesAt: row.exam.closesAt ?? null,
        };
      })
      .sort((a, b) => (b.submittedAt ?? b.closesAt ?? new Date(0)).getTime() - (a.submittedAt ?? a.closesAt ?? new Date(0)).getTime())
      .slice(0, MAX_ASSESSMENTS);

    const homework = assessments.filter((row) => row.homework && row.state !== 'not_started' && row.state !== 'in_progress');
    const standing = studentStanding({
      attendance: attendance.counts,
      lessons: { completed: courses.reduce((sum, row) => sum + row.completed, 0), total: courses.reduce((sum, row) => sum + row.total, 0) },
      homework: { submitted: homework.filter((row) => row.state !== 'missed').length, due: homework.length },
      grades: assessments.filter((row) => row.released && row.maxScore).map((row) => (row.score ?? 0) / (row.maxScore as number)),
    });

    const guardian = student.guardian?.phone || student.guardian?.email ? student.guardian : null;
    return {
      success: true,
      message: 'تم جلب الملف',
      name: studentNames.get(accountId) ?? '—',
      phone: student.phone ?? null,
      studentCode: student.studentCode ?? null,
      attendance: { ...attendance.counts, recent: attendance.recent },
      courses: withTeachers,
      assessments,
      guardian: guardian
        ? { name: guardian.name ?? null, phone: guardian.phone ?? null, email: guardian.email ?? null, optedOut: Boolean(guardian.optOutAt) }
        : null,
      edits: attendance.edits.map((edit) => ({ ...edit, by: names.get(edit.by) ?? '—' })),
      standing,
    };
  }
}
