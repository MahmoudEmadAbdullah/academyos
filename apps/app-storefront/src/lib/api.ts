import { env } from './env';
import { requestedLocaleSafe } from './i18n/request-locale';

export class ApiError extends Error {
  constructor(
    message: string,
    readonly code?: string,
    readonly statusCode?: number,
    readonly details?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

interface GraphQLResponse<T> {
  data?: T;
  errors?: Array<{
    message: string;
    extensions?: { code?: string; statusCode?: number; details?: Record<string, unknown> };
  }>;
}

function buildGetUrl(query: string, variables?: Record<string, unknown>): string {
  const url = new URL(env.apiUrl);
  url.searchParams.set('query', query);
  if (variables) url.searchParams.set('variables', JSON.stringify(variables));
  return url.toString();
}

interface RequestOptions {
  variables?: Record<string, unknown>;
  revalidate?: number;
  tags?: string[];
  headers?: Record<string, string>;
}

export async function gql<T>(query: string, options: RequestOptions = {}): Promise<T> {
  const { variables, tags, headers } = options;

  const revalidate = headers?.authorization ? 0 : (options.revalidate ?? env.revalidateSeconds);
  const cacheable = revalidate > 0;

  const locale = await requestedLocaleSafe();
  const localeHeader: Record<string, string> = locale ? { 'x-locale': locale } : {};

  const response = cacheable
    ? await fetch(buildGetUrl(query, variables), {
        method: 'GET',
        headers: { 'apollo-require-preflight': 'true', ...localeHeader },
        next: { revalidate, tags },
      })
    : await fetch(env.apiUrl, {
        method: 'POST',
        headers: { 'content-type': 'application/json', ...localeHeader, ...headers },
        body: JSON.stringify({ query, variables }),
        next: { revalidate: 0 },
      });

  if (!response.ok) {
    throw new ApiError(`فشل الاتصال بالخادم (${response.status})`, undefined, response.status);
  }

  const body = (await response.json()) as GraphQLResponse<T>;

  const error = body.errors?.[0];
  if (error) {
    throw new ApiError(
        error.message,
        error.extensions?.code,
        error.extensions?.statusCode,
        error.extensions?.details,
      );
  }

  if (!body.data) throw new ApiError('لم يُرجع الخادم بيانات');

  return body.data;
}
