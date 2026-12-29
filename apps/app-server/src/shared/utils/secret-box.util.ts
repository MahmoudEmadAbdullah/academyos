import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto';

export interface SealedSecret {
  v: number;
  iv: string;
  tag: string;
  data: string;
}

const KEY_VERSION = 1;

function keyFrom(base64: string): Buffer {
  const key = Buffer.from(base64, 'base64');
  if (key.length !== 32) throw new Error('PAYMENT_CREDENTIALS_KEY لازم يكون ٣٢ بايت base64');
  return key;
}

export function seal(plain: string, base64Key: string): SealedSecret {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', keyFrom(base64Key), iv);
  const data = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);

  return {
    v: KEY_VERSION,
    iv: iv.toString('base64'),
    tag: cipher.getAuthTag().toString('base64'),
    data: data.toString('base64'),
  };
}

export function open(sealed: SealedSecret, base64Key: string): string {
  const decipher = createDecipheriv('aes-256-gcm', keyFrom(base64Key), Buffer.from(sealed.iv, 'base64'));
  decipher.setAuthTag(Buffer.from(sealed.tag, 'base64'));
  return Buffer.concat([decipher.update(Buffer.from(sealed.data, 'base64')), decipher.final()]).toString('utf8');
}

export const secretHint = (plain: string): string => (plain.length <= 4 ? '••••' : `••••${plain.slice(-4)}`);
