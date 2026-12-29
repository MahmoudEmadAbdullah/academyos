import { notFound } from 'next/navigation';
import { formatIssued, getCertificate } from '@/lib/certificates';
import { getI18n } from '@/lib/i18n/current';

const AR = {
  title: 'شهادة إتمام',
  lead: 'تشهد المنصّة بأنّ',
  forCompleting: 'قد أتمّ بنجاح متطلّبات',
  issuedOn: 'تاريخ الإصدار',
  code: 'كود التحقّق',
  switchLabel: 'لغة الشهادة',
  verify: 'هذه الصفحة هي التحقّق نفسه — كل من لديه الكود يستطيع فتحها ورؤية البيانات نفسها.',
} as const;

const EN = {
  title: 'Certificate of Completion',
  lead: 'This is to certify that',
  forCompleting: 'has successfully completed',
  issuedOn: 'Issued on',
  code: 'Verification code',
  switchLabel: 'Certificate language',
  verify: 'This page is the verification — anyone with the code can open it and see the same details.',
} as const;

export async function loadCertificateView(code: string, lang?: string) {
  const certificate = await getCertificate(code);
  if (!certificate) notFound();

  const en = lang ? lang === 'en' : (await getI18n()).locale === 'en';
  return {
    certificate,
    en,
    dir: en ? ('ltr' as const) : ('rtl' as const),
    lang: en ? ('en' as const) : ('ar' as const),
    name: en ? certificate.studentNameEn : certificate.studentNameAr,
    issued: formatIssued(certificate.issuedAt, en ? 'en' : 'ar'),
    t: en ? EN : AR,
  };
}

export type CertificateViewProps = Awaited<ReturnType<typeof loadCertificateView>>;
