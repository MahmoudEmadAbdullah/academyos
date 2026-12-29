import { Controller, Get, Param, Res } from '@nestjs/common';
import type { Response } from 'express';
import { STREAM_ROUTE, STREAM_TOKEN_TTL_SEC } from 'src/shared/constants';
import { AuthorizeLessonPlaybackService } from 'src/domains/courses/access/services';
import { OpenMediaStreamService } from 'src/domains/media/media/services';
import {
  BuildStreamPlaylistService,
  StreamClaims,
  VerifyStreamTokenService,
} from 'src/domains/cdn/streaming/services';

@Controller(STREAM_ROUTE)
export class RestStreamController {
  constructor(
    private readonly verifyStreamTokenService: VerifyStreamTokenService,
    private readonly authorizeLessonPlaybackService: AuthorizeLessonPlaybackService,
    private readonly openMediaStreamService: OpenMediaStreamService,
    private readonly buildStreamPlaylistService: BuildStreamPlaylistService,
  ) {}

  @Get(':token/master.m3u8')
  async master(@Param('token') token: string, @Res() res: Response) {
    await this.playlist(token, 'master.m3u8', res);
  }

  @Get(':token/:rendition/index.m3u8')
  async rendition(@Param('token') token: string, @Param('rendition') rendition: string, @Res() res: Response) {
    await this.playlist(token, `${rendition}/index.m3u8`, res);
  }

  @Get(':token/key')
  async key(@Param('token') token: string, @Res() res: Response) {
    const claims = await this.authorize(token);
    const stream = await this.openMediaStreamService.execute(claims.m, claims.p, { withKey: true });

    this.headers(res, 'application/octet-stream');
    res.send(stream.key);
  }

  private async playlist(token: string, file: string, res: Response) {
    const claims = await this.authorize(token);
    const stream = await this.openMediaStreamService.execute(claims.m, claims.p);

    const body = await this.buildStreamPlaylistService.execute({
      folder: stream.folder,
      file,
      keyUri: '../key',
      ttlSec: STREAM_TOKEN_TTL_SEC,
    });

    this.headers(res, 'application/vnd.apple.mpegurl');
    res.send(body);
  }

  private async authorize(token: string): Promise<StreamClaims> {
    const claims = this.verifyStreamTokenService.execute(token);
    await this.authorizeLessonPlaybackService.execute({
      platform: claims.p,
      account: claims.a,
      platformAccount: claims.pa,
      sessionId: claims.sid,
      lesson: claims.l,
      media: claims.m,
    });
    return claims;
  }

  private headers(res: Response, contentType: string) {
    res.setHeader('Content-Type', contentType);
    res.setHeader('Cache-Control', 'no-store, private');
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  }
}
