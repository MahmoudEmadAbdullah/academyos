import { env } from '@/lib/env';
import { getMessages } from '@/lib/i18n';

export function PoweredBy({ locale }: { locale?: string }) {
  const copy = getMessages(locale).common.poweredBy;

  return (
    <a className="sc-powered" href={`https://${env.mainPlatformDomain}`} target="_blank" rel="noopener">
      {copy.lead} <strong>{copy.brand}</strong>
    </a>
  );
}
