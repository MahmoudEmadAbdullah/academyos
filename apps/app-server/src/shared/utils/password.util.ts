import * as bcrypt from 'bcrypt';
import { PASSWORD_SALT_ROUNDS } from 'src/shared/constants';

export const hashPassword = (plain: string): Promise<string> =>
  bcrypt.hash(plain, PASSWORD_SALT_ROUNDS);

export const comparePassword = (plain: string, hash: string): Promise<boolean> =>
  bcrypt.compare(plain, hash);
