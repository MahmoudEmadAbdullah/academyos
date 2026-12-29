import { RequestFingerprint } from 'src/shared/types/request-fingerprint.type';
import { ClientType } from '@academyos/enums';

export interface AuthContext {
  client: ClientType;
  fingerprint?: RequestFingerprint;
}
