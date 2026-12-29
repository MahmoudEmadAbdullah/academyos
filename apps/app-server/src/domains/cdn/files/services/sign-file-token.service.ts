import { Injectable } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import { FILE_TOKEN_TTL_SEC } from 'src/shared/constants';
import { fileTokenSecret } from './file-token.util';

export interface FileClaims {
  m: string;
  l: string;
  p: string;
  a: string;
  pa: string;
  sid: string;
}

@Injectable()
export class SignFileTokenService {
  execute(claims: FileClaims): { token: string; expiresAt: Date } {
    const token = jwt.sign(claims, fileTokenSecret(), { expiresIn: FILE_TOKEN_TTL_SEC, audience: 'file' });
    return { token, expiresAt: new Date(Date.now() + FILE_TOKEN_TTL_SEC * 1000) };
  }
}
