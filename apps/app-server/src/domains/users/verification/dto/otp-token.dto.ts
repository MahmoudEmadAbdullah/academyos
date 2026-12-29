import { JwtPayload } from 'jsonwebtoken';
import { IdentifierType, OtpPurpose, TokenPurpose } from '@academyos/enums';

export interface OtpTokenPayload extends JwtPayload {
  typ: TokenPurpose.OTP;
  otpId: string;
  type: IdentifierType;
  identifier: string;
  purpose: OtpPurpose;
  country?: string | null;
  verified: boolean;
  userId?: string;
}

export interface OtpSentResult {
  otpId: string;
  resent: boolean;
}
