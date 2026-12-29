import { createHash } from 'node:crypto';

export function streamTokenSecret(): string {
  const base = process.env.JWT_SECRET;
  if (!base) throw new Error('JWT_SECRET is not configured');
  return createHash('sha256').update(`${base}|academyos-stream-token`).digest('base64');
}
