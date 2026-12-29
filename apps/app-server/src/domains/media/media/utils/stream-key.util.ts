import { SealedSecret, open, seal } from 'src/shared/utils/secret-box.util';

const secret = (): string => {
  const value = process.env.STREAM_KEY_SECRET;
  if (!value) throw new Error('STREAM_KEY_SECRET is not configured');
  return value;
};

export const sealStreamKey = (key: Buffer): SealedSecret => seal(key.toString('base64'), secret());

export const openStreamKey = (sealed: SealedSecret): Buffer => Buffer.from(open(sealed, secret()), 'base64');
