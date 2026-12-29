import { Injectable } from '@nestjs/common';
import { PREVIEW_TOKEN_TTL } from 'src/shared/constants';
import { AuthException } from 'src/shared/exceptions/auth.exception';
import { jwtSign, jwtVerify } from 'src/shared/utils/jwt.util';
import { AuthErrorCode, TokenPurpose } from '@academyos/enums';

interface PreviewTokenPayload {
  typ: TokenPurpose.PREVIEW;
  platform: string;
  platformTheme?: string;
}

export interface PreviewTarget {
  platform: string;
  platformTheme: string | null;
}

@Injectable()
export class PreviewTokenService {
  issue(platformId: string, platformThemeId?: string | null): string {
    return jwtSign(
      {
        typ: TokenPurpose.PREVIEW,
        platform: platformId,
        ...(platformThemeId ? { platformTheme: platformThemeId } : {}),
      },
      { expiresIn: PREVIEW_TOKEN_TTL },
    );
  }

  verify(token: string): PreviewTarget {
    const payload = jwtVerify<PreviewTokenPayload>(token);

    if (!payload || payload.typ !== TokenPurpose.PREVIEW || !payload.platform) {
      throw new AuthException(AuthErrorCode.TOKEN_INVALID, 'رابط المعاينة غير صالح أو انتهت صلاحيته');
    }

    return { platform: payload.platform, platformTheme: payload.platformTheme ?? null };
  }
}
