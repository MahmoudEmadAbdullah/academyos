import { ForbiddenException, Injectable } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { VerifyAccessSessionService } from 'src/domains/users/auth/sessions/services';
import { FindPlatformAccountService } from 'src/domains/accounts/platform-accounts/services';
import { Course, CourseDocument } from '../../courses/schemas/course.schema';
import { Lesson, LessonDocument } from '../../courses/schemas/lesson.schema';
import { CheckCourseAccessService } from './check-course-access.service';
import { CourseStatus, LessonKind, PlatformAccountStatus, SessionSubject } from '@academyos/enums';

export interface PlaybackSubject {
  platform: string;
  account: string;
  platformAccount: string;
  sessionId: string;
  lesson: string;
  media: string;
  kind?: LessonKind;
}

@Injectable()
export class AuthorizeLessonPlaybackService {
  constructor(
    @InjectModel(Course.name) private readonly courseModel: Model<CourseDocument>,
    @InjectModel(Lesson.name) private readonly lessonModel: Model<LessonDocument>,
    private readonly verifyAccessSessionService: VerifyAccessSessionService,
    private readonly findPlatformAccountService: FindPlatformAccountService,
    private readonly checkCourseAccessService: CheckCourseAccessService,
  ) {}

  async execute(subject: PlaybackSubject): Promise<void> {
    const denied = () => new ForbiddenException({ code: 'PLAYBACK_DENIED', message: 'غير مسموح بفتح هذا المحتوى' });

    await this.verifyAccessSessionService.execute({
      sessionId: subject.sessionId,
      subject: subject.account,
      subjectType: SessionSubject.ACCOUNT,
    });

    const platformAccount = await this.findPlatformAccountService.byId(subject.platform, subject.platformAccount);
    if (!platformAccount || platformAccount.status !== PlatformAccountStatus.ACTIVE) throw denied();
    if (String(platformAccount.account) !== subject.account) throw denied();

    const platform = new Types.ObjectId(subject.platform);
    const media = new Types.ObjectId(subject.media);
    const kind = subject.kind ?? LessonKind.VIDEO;
    const lesson = await this.lessonModel.findOne({
      _id: new Types.ObjectId(subject.lesson),
      platform,
      deleted: false,
      ...(kind === LessonKind.FILE ? { $or: [{ kind, media }, { 'attachments.media': media }] } : { kind, media }),
    });
    if (!lesson) throw denied();

    const course = await this.courseModel.findOne({
      _id: lesson.course,
      platform,
      status: CourseStatus.PUBLISHED,
      deleted: false,
    });
    if (!course) throw denied();

    const access = await this.checkCourseAccessService.execute(subject.platformAccount, course, {
      preview: lesson.preview,
    });
    if (!access.allowed) throw denied();
  }
}
