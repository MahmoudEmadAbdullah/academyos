import { PdfViewer } from '@/components/PdfViewer';
import { lessonFileHref } from '@/lib/routes';
import type { LessonDownload } from '@/lib/courses';
import { getI18n } from '@/lib/i18n/current';

const KIND_LABEL: Record<string, string> = {
  'application/pdf': 'PDF',
  'application/msword': 'Word',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': 'Word',
  'application/vnd.ms-excel': 'Excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': 'Excel',
  'application/vnd.ms-powerpoint': 'PowerPoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation': 'PowerPoint',
};

export async function LessonFile({
  courseSlug,
  lessonId,
  file,
}: {
  courseSlug: string;
  lessonId: string;
  file: LessonDownload;
}) {
  const pdf = file.mimetype === 'application/pdf';
  const { m } = await getI18n();
  const kind = file.mimetype === 'text/plain' ? m.lesson.text : (KIND_LABEL[file.mimetype] ?? m.lesson.file);

  return (
    <>
      <div className="sc-file">
        <div className="sc-file__info">
          <span className="sc-file__kind">{kind}</span>
          <span className="sc-file__name" dir="auto">
            {file.name}
          </span>
          <span className="sc-file__size">{m.lesson.size(file.sizeInBytes)}</span>
        </div>
        {pdf ? null : (
          <a className="sc-button" href={lessonFileHref(courseSlug, lessonId)} target="_blank" rel="noopener noreferrer">
            {file.mimetype === 'text/plain' ? m.lesson.openFile : m.lesson.download}
          </a>
        )}
      </div>

      {pdf ? <PdfViewer src={lessonFileHref(courseSlug, lessonId)} title={file.name} /> : null}
    </>
  );
}
