export function assetUrl(
  cdn: string | undefined,
  folder: string,
  file: string | null | undefined,
): string | null {
  if (!cdn || !file) return null;
  return `${cdn.replace(/\/+$/, '')}/${folder}/${file}`;
}

export function storageEndpoint(raw: string | undefined | null): string | undefined {
  const value = raw?.trim();
  if (!value) return undefined;
  return value.replace(/^(https?:\/\/)localhost(?=[:/]|$)/i, '$1127.0.0.1');
}

export function cdnBaseUrl(): string {
  const explicit = process.env.CDN?.trim();
  if (explicit) return explicit.replace(/\/+$/, '');

  const bucket = process.env.AWS_S3_BUCKET ?? '';
  const endpoint = storageEndpoint(process.env.AWS_ENDPOINT_URL_S3);
  if (endpoint) return `${endpoint.replace(/\/+$/, '')}/${bucket}`;

  const region = process.env.AWS_REGION || 'us-east-1';
  return `https://${bucket}.s3.${region}.amazonaws.com`;
}

export const cdnPublicUrl = (key: string): string =>
  `${cdnBaseUrl()}/${key.split('/').map(encodeURIComponent).join('/')}`;
