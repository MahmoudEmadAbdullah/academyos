import { ThemeDocument } from 'src/domains/themes/themes/schemas/theme.schema';
import { themePreviewUrl } from '../../../api-gateway/themes/platform-themes/theme-preview-url';

const DEFAULT_ORIGIN = process.env.STOREFRONT_ORIGIN || 'http://localhost:3100';

export async function toAdminTheme(theme: ThemeDocument, storefrontOrigin: string = DEFAULT_ORIGIN, extra: Record<string, unknown> = {}) {
  if (theme.latestVersion && !theme.populated('latestVersion')) {
    await theme.populate({ path: 'latestVersion', select: 'version semver layoutKey layoutVersion status publishedAt' });
  }

  const plain = theme.toObject({ virtuals: true });
  return {
    ...plain,
    _id: String(theme._id),
    coverUrl: themePreviewUrl(plain, storefrontOrigin),
    hasCover: Boolean(plain.cover),
    coverUrlEn: themePreviewUrl(plain, storefrontOrigin, 'en'),
    hasCoverEn: Boolean(plain.coverEn),
    hidden: Boolean(plain.hidden),
    tags: plain.tags ?? [],
    installsCount: plain.installsCount ?? 0,
    ratingAverage: plain.ratingAverage ?? 0,
    ratingCount: plain.ratingCount ?? 0,
    ...extra,
  };
}
