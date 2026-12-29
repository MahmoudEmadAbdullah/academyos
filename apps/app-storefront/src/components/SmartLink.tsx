import Link from 'next/link';

export const isInternalHref = (href: string): boolean => href.startsWith('/') && !href.startsWith('//');

export function SmartLink({ href, ...props }: React.ComponentProps<'a'> & { href: string }) {
  return isInternalHref(href) ? <Link href={href} {...props} /> : <a href={href} {...props} />;
}
