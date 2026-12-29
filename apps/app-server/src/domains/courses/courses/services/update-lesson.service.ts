import { BadRequestException, Injectable } from '@nestjs/common';
import { LESSON_MEDIA_KIND } from 'src/shared/constants';
import { buildCheckpoints } from '../utils/lesson-checkpoints.util';
import { AssertMediaBelongsToPlatformService } from 'src/domains/media/media/services';
import { LessonDocument } from '../schemas/lesson.schema';
import { UpdateLessonDto } from '../dto/course.dto';
import { FindLessonService } from './find-lesson.service';
import { LESSON_ATTACHMENTS_MAX } from '@academyos/constants';
import { LessonKind, MediaStatus } from '@academyos/enums';

@Injectable()
export class UpdateLessonService {
  constructor(
    private readonly findLessonService: FindLessonService,
    private readonly assertMediaBelongsToPlatformService: AssertMediaBelongsToPlatformService,
  ) {}

  async execute(platformId: string, id: string, data: UpdateLessonDto): Promise<LessonDocument> {
    const lesson = await this.findLessonService.execute(platformId, id);

    if (data.title !== undefined) {
      if (!data.title.trim()) throw new BadRequestException('عنوان الدرس مطلوب');
      lesson.title = data.title.trim();
    }

    if (data.body !== undefined) lesson.body = data.body?.trim() ? data.body : null;
    if (data.preview !== undefined) lesson.preview = data.preview;

    if (data.media !== undefined) {
      if (data.media === null) {
        lesson.media = null;
        lesson.durationSec = null;
        if (lesson.kind === LessonKind.VIDEO) lesson.kind = LessonKind.TEXT;
      } else {
        const media = await this.assertMediaBelongsToPlatformService.execute(data.media, platformId);

        if (media.status !== MediaStatus.READY) {
          throw new BadRequestException('لم يكتمل رفع الملف بعد');
        }
        const expected = lesson.kind === LessonKind.FILE ? LESSON_MEDIA_KIND[LessonKind.FILE] : LESSON_MEDIA_KIND[LessonKind.VIDEO];
        if (media.kind !== expected) {
          throw new BadRequestException(
            lesson.kind === LessonKind.FILE ? 'يحتاج هذا الدرس إلى ملف (PDF أو مستند)' : 'يحتاج هذا الدرس إلى فيديو',
          );
        }

        lesson.media = media._id as never;
        lesson.durationSec = media.durationSec ?? null;
        if (lesson.kind === LessonKind.TEXT) lesson.kind = LessonKind.VIDEO;
      }
    }

    if (data.attachments !== undefined) lesson.attachments = (await this.attachments(platformId, data.attachments)) as never;

    if (data.checkpoints !== undefined) {
      if (lesson.kind !== LessonKind.VIDEO) {
        throw new BadRequestException('الأسئلة داخل الفيديو تحتاج إلى فيديو في الدرس');
      }
      lesson.checkpoints = buildCheckpoints(data.checkpoints, lesson.checkpoints, lesson.durationSec) as never;
    }

    return lesson.save();
  }

  private async attachments(platformId: string, ids: string[]): Promise<{ media: unknown; title: string }[]> {
    const unique = [...new Set(ids.map(String))];
    if (unique.length > LESSON_ATTACHMENTS_MAX) {
      throw new BadRequestException(`الحدّ الأقصى ${LESSON_ATTACHMENTS_MAX} ملفات للدرس`);
    }
    const rows: { media: unknown; title: string }[] = [];
    for (const id of unique) {
      const media = await this.assertMediaBelongsToPlatformService.execute(id, platformId);
      if (media.status !== MediaStatus.READY) throw new BadRequestException('لم يكتمل رفع الملف بعد');
      if (media.kind !== LESSON_MEDIA_KIND[LessonKind.FILE]) throw new BadRequestException('ملفات الدرس مستندات (PDF أو مستند)');
      rows.push({ media: media._id, title: media.file ?? 'ملف' });
    }
    return rows;
  }
}
