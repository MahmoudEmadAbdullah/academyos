import { cache } from 'react';
import { cookies, headers } from 'next/headers';
import { notFound, redirect } from 'next/navigation';
import { ApiError, gql } from './api';
import { RENDER_PAGE, RENDER_TEMPLATE } from './queries';
import { resolveHost } from './host';
import { PREVIEW_COOKIE } from './routes';
import { requestedLocale } from './i18n/request-locale';
import type { RenderedPage } from '@/types/platform';

const PREVIEW_TOKEN_ERRORS = new Set(['TOKEN_INVALID', 'TOKEN_EXPIRED', 'TOKEN_MISSING']);

export class PreviewExpiredError extends Error {
  constructor() {
    super('انتهت صلاحية رابط المعاينة');
    this.name = 'PreviewExpiredError';
  }
}

interface RenderPageResponse {
  renderPage: RenderedPage & { success: boolean; message: string };
}

export interface PageRequest {
  preview?: string;
  platform?: string;
}

export const platformCacheTag = (host: string) => `platform:${host}`;

export const pageCacheTag = (host: string, path: string) => `page:${host}:${path}`;

const HOSTNAME = /^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/i;

async function fallbackUrl(error: ApiError, path: string): Promise<string | null> {
  if (error.code !== 'DOMAIN_NOT_IN_PLAN') return null;
  const target = error.details?.redirectHost;
  if (typeof target !== 'string' || !HOSTNAME.test(target)) return null;

  const incoming = await headers();
  const port = (incoming.get('x-forwarded-host') ?? incoming.get('host') ?? '').match(/:(\d+)$/)?.[1];
  const scheme = incoming.get('x-forwarded-proto') ?? (port ? 'http' : 'https');
  return `${scheme}://${target}${port ? `:${port}` : ''}${path}`;
}

export async function rememberedPreview(): Promise<string | undefined> {
  const value = (await cookies()).get(PREVIEW_COOKIE)?.value;
  return value || undefined;
}

const TEMPLATE_PREFIX = '@';
const queryOf = (path: string) => (path.startsWith(TEMPLATE_PREFIX) ? RENDER_TEMPLATE : RENDER_PAGE);
const targetOf = (path: string) => (path.startsWith(TEMPLATE_PREFIX) ? { key: path.slice(TEMPLATE_PREFIX.length) } : { path });

const renderPage = cache(async (host: string, path: string, preview: string, locale: string | null): Promise<RenderedPage> => {
  const data = await gql<RenderPageResponse>(queryOf(path), {
    variables: { host, ...targetOf(path), preview, locale },
    revalidate: 0,
    tags: [platformCacheTag(host), pageCacheTag(host, path)],
  });
  return data.renderPage;
});

const loadPage = cache(
  async (path: string, preview: string | undefined, platform: string | undefined): Promise<RenderedPage> => {
    const host = await resolveHost(platform);
    if (!host) notFound();
    const locale = await requestedLocale();

    const remembered = preview ? undefined : await rememberedPreview();
    let previewEnded = false;
    if (remembered) {
      try {
        return { ...(await renderPage(host, path, remembered, locale)), remembered: true };
      } catch (error) {
        if (!(error instanceof ApiError)) throw error;
        previewEnded = Boolean(error.code && PREVIEW_TOKEN_ERRORS.has(error.code));
      }
    }

    try {
      if (preview) return await renderPage(host, path, preview, locale);
      const data = await gql<RenderPageResponse>(queryOf(path), {
        variables: { host, ...targetOf(path), preview: null, locale },
        tags: [platformCacheTag(host), pageCacheTag(host, path)],
      });

      return previewEnded ? { ...data.renderPage, previewEnded: true } : data.renderPage;
    } catch (error) {
      if (error instanceof ApiError) {
        const fallback = preview ? null : await fallbackUrl(error, path);
        if (fallback) redirect(fallback);
        if (error.statusCode === 404 || error.code === 'NOT_FOUND') notFound();
        if (preview && error.code && PREVIEW_TOKEN_ERRORS.has(error.code)) {
          throw new PreviewExpiredError();
        }
      }
      throw error;
    }
  },
);

export const getPage = (path: string, request: PageRequest = {}): Promise<RenderedPage> =>
  loadPage(path, request.preview || undefined, request.platform || undefined);

export const getTemplate = (key: 'blog' | 'article', request: PageRequest = {}): Promise<RenderedPage> =>
  loadPage(`${TEMPLATE_PREFIX}${key}`, request.preview || undefined, request.platform || undefined);

export const segmentsToPath = (segments?: string[]): string =>
  segments?.length ? `/${segments.join('/')}` : '/';
