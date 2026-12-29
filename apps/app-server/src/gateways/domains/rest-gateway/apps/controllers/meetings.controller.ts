import { Body, Controller, ForbiddenException, Get, HttpCode, Logger, NotFoundException, Param, Post, Query, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { ConnectMeetingAppService, DisconnectMeetingAppService } from 'src/domains/apps/meetings/services';
import { verifyZoomSignature, zoomUrlValidation } from 'src/domains/apps/meetings/utils/meeting-oauth.util';
import { MEETING_OAUTH_ROUTE, ZOOM_WEBHOOK_ROUTE } from 'src/shared/constants';
import { MeetingProvider } from '@academyos/enums';

type ZoomEvent = {
  event?: string;
  payload?: { plainToken?: string; user_id?: string; account_id?: string };
};

const header = (req: Request, name: string): string | undefined => {
  const value = req.headers[name];
  return Array.isArray(value) ? value[0] : value;
};

@Controller()
export class RestMeetingsController {
  private readonly logger = new Logger(RestMeetingsController.name);

  constructor(
    private readonly connectMeetingAppService: ConnectMeetingAppService,
    private readonly disconnectMeetingAppService: DisconnectMeetingAppService,
  ) {}

  @Get(`${MEETING_OAUTH_ROUTE}/:provider/callback`)
  async callback(
    @Param('provider') provider: string,
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Query('error') error: string | undefined,
    @Res() res: Response,
  ): Promise<void> {
    if (!Object.values(MeetingProvider).includes(provider as MeetingProvider)) throw new NotFoundException();
    const { target } = await this.connectMeetingAppService.complete(provider as MeetingProvider, { code, state, error });
    res.setHeader('Cache-Control', 'no-store, private');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.redirect(302, target);
  }

  @Post(ZOOM_WEBHOOK_ROUTE)
  @HttpCode(200)
  async zoom(@Body() body: ZoomEvent, @Req() req: Request & { rawBody?: Buffer }): Promise<unknown> {
    const secret = process.env.ZOOM_WEBHOOK_SECRET ?? '';
    const ok = verifyZoomSignature(req.rawBody?.toString('utf8') ?? null, header(req, 'x-zm-request-timestamp'), header(req, 'x-zm-signature'), secret);
    if (!ok) throw new ForbiddenException('invalid signature');

    if (body?.event === 'endpoint.url_validation' && body.payload?.plainToken) {
      return zoomUrlValidation(body.payload.plainToken, secret);
    }
    if (body?.event === 'app_deauthorized' && body.payload?.user_id) {
      const removed = await this.disconnectMeetingAppService.byExternalUser(MeetingProvider.ZOOM, body.payload.user_id);
      this.logger.log(`zoom app deauthorized · ${removed} connection(s) removed`);
    }
    return { ok: true };
  }
}
