import Image from 'next/image';
import type { ImageProps } from 'next/image';

type Props = Omit<ImageProps, 'src' | 'alt'> & {
  src?: string | null;
  alt?: string | null;
  fallback?: React.ReactNode;
};

const ASSET_PREFIX = 'asset://';
const SAFE_NAME = /^[a-z0-9-]+(\.(jpg|png|webp))?$/;

function resolveSrc(src: string): string | null {
  if (!src.startsWith(ASSET_PREFIX)) return src;

  const name = src.slice(ASSET_PREFIX.length);
  if (!SAFE_NAME.test(name)) return null;
  return `/theme-assets/${name.includes('.') ? name : `${name}.svg`}`;
}

export function SafeImage({ src, alt, fallback = null, ...props }: Props) {
  const resolved = src ? resolveSrc(src) : null;
  if (!resolved) return <>{fallback}</>;

  return <Image src={resolved} alt={alt ?? ''} {...props} />;
}
