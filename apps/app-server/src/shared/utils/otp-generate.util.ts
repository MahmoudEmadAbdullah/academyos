import { randomInt } from 'crypto';

export const otpGenerate = (digits: number): string => {
  const min = 10 ** (digits - 1);
  const max = 10 ** digits;
  return randomInt(min, max).toString();
};
