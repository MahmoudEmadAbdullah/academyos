import type { SupportedLocale } from 'src/shared/constants';
import { cdnPublicUrl } from 'src/shared/utils/cdn.util';

export function themePreviewUrl(
  theme: { cover?: string | null; coverEn?: string | null; preview?: unknown; previewImage?: string | null } | null | undefined,
  storefrontOrigin: string,
  locale: SupportedLocale = 'ar',
): string | null {
  if (!theme) return null;

  if (locale === 'en' && theme.coverEn) return cdnPublicUrl(theme.coverEn);

  if (theme.cover) return cdnPublicUrl(theme.cover);

  const uploaded = (theme.preview as { fileUrl?: string } | null)?.fileUrl;
  if (uploaded) return uploaded;

  const image = theme.previewImage;
  if (!image) return null;

  return image.startsWith('http') ? image : `${storefrontOrigin}${image}`;
}
