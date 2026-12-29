import * as jwt from 'jsonwebtoken';
import { JwtPayload, SignOptions } from 'jsonwebtoken';

const secret = (): string => {
  const value = process.env.JWT_SECRET;
  if (!value) throw new Error('JWT_SECRET environment variable is not set');
  return value;
};

export const jwtSign = (payload: JwtPayload, options?: SignOptions): string =>
  jwt.sign(payload, secret(), options);

export const jwtVerify = <T extends JwtPayload = JwtPayload>(
  token: string,
): T | null => {
  try {
    const decoded = jwt.verify(token, secret());
    return typeof decoded === 'string' ? null : (decoded as T);
  } catch {
    return null;
  }
};
