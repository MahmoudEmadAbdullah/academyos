import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { PlatformShell } from '@/components/PlatformShell';
import { getLegalPage } from '@/lib/legal';
import { languageAlternates } from '@/lib/i18n/metadata';
import { LEGAL_SLUGS, type LegalKey } from '@/lib/routes';
import { readStudent } from '@/lib/student-session';
import { loadLegalView } from './model';

export async function legalMetadata(key: LegalKey): Promise<Metadata> {
  const [page, alternates] = await Promise.all([getLegalPage(key), languageAlternates(LEGAL_SLUGS[key])]);
  if (!page) return { robots: { index: false } };
  return { title: page.title, description: page.lead || undefined, alternates };
}

export async function LegalRoute({ pageKey }: { pageKey: LegalKey }) {
  const [model, student] = await Promise.all([loadLegalView(pageKey), readStudent()]);
  const { page } = model;
  if (!page) notFound();

  return (
    <PlatformShell student={student}>
      {({ layout }) => {
        const View = layout.views.legal;
        return <View {...model} page={page} />;
      }}
    </PlatformShell>
  );
}
