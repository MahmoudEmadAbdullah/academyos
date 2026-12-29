import { createHash } from 'node:crypto';

export function fileTokenSecret(): string {
  const base = process.env.JWT_SECRET;
  if (!base) throw new Error('JWT_SECRET is not configured');
  return createHash('sha256').update(`${base}|academyos-file-token`).digest('base64');
}
