import type { Metadata } from 'next';
import { PlatformShell } from '@/components/PlatformShell';
import { readStudent } from '@/lib/student-session';
import { loadExamView } from '@/views/exam/model';
import { pageTitle } from '@/lib/i18n/metadata';

export const generateMetadata = (): Promise<Metadata> => pageTitle('exam');

export const dynamic = 'force-dynamic';

interface Props {
  params: Promise<{ exam: string }>;
  searchParams: Promise<{ e?: string }>;
}

export default async function ExamPage({ params, searchParams }: Props) {
  const [{ exam: id }, query] = await Promise.all([params, searchParams]);
  const [model, student] = await Promise.all([loadExamView(id, readStudent(), query), readStudent()]);

  return (
    <PlatformShell student={student}>
      {({ layout }) => {
        const View = layout.views.exam;
        return <View {...model} />;
      }}
    </PlatformShell>
  );
}
