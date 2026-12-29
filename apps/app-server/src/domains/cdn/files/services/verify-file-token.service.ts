import { ForbiddenException, Injectable } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import { FileClaims } from './sign-file-token.service';
import { fileTokenSecret } from './file-token.util';

@Injectable()
export class VerifyFileTokenService {
  execute(token: string): FileClaims {
    try {
      const claims = jwt.verify(token, fileTokenSecret(), { audience: 'file' }) as FileClaims;
      if (!claims.m || !claims.l || !claims.p || !claims.a || !claims.pa || !claims.sid) throw new Error('claims');
      return claims;
    } catch {
      throw new ForbiddenException({ code: 'FILE_LINK_EXPIRED', message: 'انتهت صلاحية رابط الملف — يُرجى فتح الدرس من جديد' });
    }
  }
}
