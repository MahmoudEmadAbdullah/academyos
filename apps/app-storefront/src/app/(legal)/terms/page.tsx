import { LegalRoute, legalMetadata } from '@/views/legal/LegalRoute';

export const generateMetadata = () => legalMetadata('terms');

export default function Page() {
  return <LegalRoute pageKey="terms" />;
}
