import { Injectable } from '@nestjs/common';
import { OTP_TOKEN_TTL } from 'src/shared/constants';
import { AuthException } from 'src/shared/exceptions/auth.exception';
import { jwtSign, jwtVerify } from 'src/shared/utils/jwt.util';
import { OtpTokenPayload } from '../dto/otp-token.dto';
import { AuthErrorCode, IdentifierType, OtpPurpose, TokenPurpose } from '@academyos/enums';

@Injectable()
export class OtpTokenService {
  issueChallenge(input: {
    otpId: string;
    type: IdentifierType;
    identifier: string;
    purpose: OtpPurpose;
    country?: string | null;
    userId?: string;
  }): string {
    return this.sign({ ...input, verified: false });
  }

  issueVerified(payload: OtpTokenPayload): string {
    const { iat, exp, ...rest } = payload;
    return this.sign({ ...rest, verified: true });
  }

  decode(token: string, options?: { requireVerified?: boolean }): OtpTokenPayload {
    const payload = jwtVerify<OtpTokenPayload>(token);

    if (!payload || payload.typ !== TokenPurpose.OTP || !payload.otpId) {
      throw new AuthException(AuthErrorCode.TOKEN_INVALID);
    }

    if (options?.requireVerified && !payload.verified) {
      throw new AuthException(AuthErrorCode.OTP_NOT_VERIFIED);
    }

    return payload;
  }

  private sign(payload: Omit<OtpTokenPayload, 'typ'>): string {
    return jwtSign(
      { ...payload, typ: TokenPurpose.OTP },
      { expiresIn: OTP_TOKEN_TTL },
    );
  }
}
