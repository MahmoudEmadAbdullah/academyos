import type { Metadata } from 'next';
import { getI18n } from '@/lib/i18n/current';
import { PlatformShell } from '@/components/PlatformShell';
import { getCertificate } from '@/lib/certificates';
import { readStudent } from '@/lib/student-session';
import { loadCertificateView } from '@/views/certificate/model';

interface Props {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ lang?: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { code } = await params;
  const [certificate, { m }] = await Promise.all([getCertificate(code), getI18n()]);
  if (!certificate) return { title: m.pages.certificateMissing, robots: { index: false } };

  return {
    title: m.course.certificateOf(certificate.studentNameAr, certificate.courseTitle),
    robots: { index: false },
  };
}

export default async function CertificatePage({ params, searchParams }: Props) {
  const [{ code }, { lang }] = await Promise.all([params, searchParams]);
  const [model, student] = await Promise.all([loadCertificateView(code, lang), readStudent()]);

  return (
    <PlatformShell student={student}>
      {({ layout }) => {
        const View = layout.views.certificate;
        return <View {...model} />;
      }}
    </PlatformShell>
  );
}
