import type { Metadata } from 'next';
import { getPage } from '@/lib/page-data';
import '@/styles/globals.css';

export async function generateMetadata(): Promise<Metadata> {
  const base: Metadata = { title: { default: 'AcademyOS', template: '%s' }, generator: 'AcademyOS' };
  try {
    const { platform } = await getPage('/');
    return platform.logoUrl ? { ...base, icons: { icon: platform.logoUrl } } : base;
  } catch {
    return base;
  }
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
