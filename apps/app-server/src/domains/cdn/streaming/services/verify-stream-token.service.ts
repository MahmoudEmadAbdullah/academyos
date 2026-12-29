import { ForbiddenException, Injectable } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import { StreamClaims } from './sign-stream-token.service';
import { streamTokenSecret } from './stream-token.util';

@Injectable()
export class VerifyStreamTokenService {
  execute(token: string): StreamClaims {
    try {
      const claims = jwt.verify(token, streamTokenSecret(), { audience: 'stream' }) as StreamClaims;
      if (!claims.m || !claims.l || !claims.p || !claims.a || !claims.pa || !claims.sid) throw new Error('claims');
      return claims;
    } catch {
      throw new ForbiddenException({ code: 'STREAM_EXPIRED', message: 'انتهت صلاحية رابط التشغيل — يُرجى فتح الدرس من جديد' });
    }
  }
}
