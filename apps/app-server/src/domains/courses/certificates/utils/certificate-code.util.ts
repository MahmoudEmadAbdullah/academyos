import { randomInt } from 'node:crypto';
import { CERTIFICATE_CODE_ALPHABET, CERTIFICATE_CODE_GROUP, CERTIFICATE_CODE_LENGTH } from 'src/shared/constants';

export const generateCertificateCode = (): string =>
  Array.from({ length: CERTIFICATE_CODE_LENGTH }, () => CERTIFICATE_CODE_ALPHABET[randomInt(CERTIFICATE_CODE_ALPHABET.length)]).join('');

export const formatCertificateCode = (code: string): string =>
  (code.match(new RegExp(`.{1,${CERTIFICATE_CODE_GROUP}}`, 'g')) ?? [code]).join('-');

export const normalizeCertificateCode = (input: string): string =>
  input.replace(/[\s-]+/g, '').toUpperCase();
