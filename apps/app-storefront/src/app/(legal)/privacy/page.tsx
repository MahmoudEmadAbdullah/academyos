import { LegalRoute, legalMetadata } from '@/views/legal/LegalRoute';

export const generateMetadata = () => legalMetadata('privacy');

export default function Page() {
  return <LegalRoute pageKey="privacy" />;
}
