import type { LessonContent } from '@/lib/courses';
import { getI18n } from '@/lib/i18n/current';
import { lessonFileHref } from '@/lib/routes';
import { AttachmentRow } from './AttachmentRow';

const KIND_LABEL: Record<string, string> = {
  'application/pdf': 'PDF',
  'application/msword': 'Word',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'Word',
  'application/vnd.ms-excel': 'Excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'Excel',
  'application/vnd.ms-powerpoint': 'PowerPoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'PowerPoint',
};

export async function LessonAttachments({ courseSlug, lessonId, files }: { courseSlug: string; lessonId: string; files: LessonContent['attachments'] }) {
  if (!files.length) return null;
  const { m } = await getI18n();
  return (
    <section className="sc-lfiles" aria-label={m.lesson.attachments}>
      <header className="sc-lfiles__head">
        <h2>{m.lesson.attachments}</h2>
        <p>{m.lesson.attachmentsHint}</p>
      </header>
      <ul className="sc-lfiles__list">
        {files.map((file) => (
          <AttachmentRow
            key={file.id}
            href={lessonFileHref(courseSlug, lessonId, file.id)}
            name={file.name}
            kind={file.mimetype === 'text/plain' ? m.lesson.text : (KIND_LABEL[file.mimetype] ?? m.lesson.file)}
            size={m.lesson.size(file.sizeInBytes)}
            pdf={file.mimetype === 'application/pdf'}
            labels={{ view: m.lesson.view, hide: m.lesson.hide, download: m.lesson.download }}
          />
        ))}
      </ul>
    </section>
  );
}
