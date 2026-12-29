import { Injectable } from '@nestjs/common';
import * as jwt from 'jsonwebtoken';
import { STREAM_TOKEN_TTL_SEC } from 'src/shared/constants';
import { streamTokenSecret } from './stream-token.util';

export interface StreamClaims {
  m: string;
  l: string;
  p: string;
  a: string;
  pa: string;
  sid: string;
}

@Injectable()
export class SignStreamTokenService {
  execute(claims: StreamClaims): { token: string; expiresAt: Date } {
    const token = jwt.sign(claims, streamTokenSecret(), { expiresIn: STREAM_TOKEN_TTL_SEC, audience: 'stream' });
    return { token, expiresAt: new Date(Date.now() + STREAM_TOKEN_TTL_SEC * 1000) };
  }
}
