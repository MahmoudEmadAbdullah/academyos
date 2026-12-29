import { Injectable } from '@nestjs/common';
import { Response } from 'express';
import { IssuedTokens } from 'src/domains/users/auth/sessions/dto/session.types';
import { RefreshCookieService } from 'src/domains/users/auth/sessions/services';
import { AdminTokens } from '../models/tokens.model';
import { RefreshTransport } from '@academyos/enums';

@Injectable()
export class AdminTokenTransportService {
  constructor(private readonly refreshCookie: RefreshCookieService) {}

  deliver(tokens: IssuedTokens, res: Response): AdminTokens {
    if (tokens.refreshTransport !== RefreshTransport.COOKIE || !tokens.refreshToken) {
      return { ...tokens, csrfToken: null };
    }

    const csrfToken = this.refreshCookie.issue(res, tokens.refreshToken, tokens.refreshExpiresAt);
    return { ...tokens, refreshToken: null, csrfToken };
  }

  clear(res: Response): void {
    this.refreshCookie.clear(res);
  }
}
