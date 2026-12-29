import { LessonFile } from '@/app/courses/lesson-file';
import { MarkDone } from '@/app/courses/mark-done';
import { LessonPlayer } from '@/components/LessonPlayer';
import type { OpenLessonProps } from './model';
import { LessonAttachments } from './LessonAttachments';

export function LessonMedia(props: OpenLessonProps) {
  return (
    <>
      <MainMedia {...props} />
      <LessonAttachments courseSlug={props.courseSlug} lessonId={props.lesson._id} files={props.lesson.attachments ?? []} />
    </>
  );
}

function MainMedia({ m, lesson, courseSlug, startAt, done, previewing }: OpenLessonProps) {
  if (lesson.playback) {
    return (
      <LessonPlayer
        manifestUrl={lesson.playback.manifestUrl}
        watermark={lesson.playback.watermark}
        title={lesson.title}
        courseSlug={courseSlug}
        lessonId={lesson._id}
        startAt={startAt}
        completed={done}
        preview={previewing}
        checkpoints={lesson.checkpoints}
      />
    );
  }

  if (lesson.download) return <LessonFile courseSlug={courseSlug} lessonId={lesson._id} file={lesson.download} />;

  if (lesson.mediaPending) {
    return (
      <div className="sc-lesson__pending" role="status">
        {lesson.kind === 'VIDEO' ? m.lesson.videoPending : m.lesson.filePending}
      </div>
    );
  }

  return null;
}

export function LessonDone({ m, lesson, courseSlug, done }: OpenLessonProps) {
  if (lesson.kind !== 'VIDEO') return <MarkDone courseSlug={courseSlug} lessonId={lesson._id} done={done} />;

  return done ? (
    <p className="sc-done" role="status">
      {m.course.lessonDone}
    </p>
  ) : null;
}
