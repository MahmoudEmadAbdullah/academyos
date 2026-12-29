import { Controller, Get, Param, Query, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { FollowCampaignLinkService } from 'src/domains/marketing/marketing/services';
import { MARKETING_COOKIE_DAYS, MARKETING_GO_ROUTE, MARKETING_VISITOR_COOKIE } from 'src/shared/constants';
import { RELAY_IP_HEADER, RELAY_KEY_HEADER, resolveClientIp } from 'src/shared/utils/client-ip.util';
import { MARKETING_CLICK_COOKIE } from '@academyos/constants';

const COOKIE_MAX_AGE_MS = MARKETING_COOKIE_DAYS * 24 * 60 * 60 * 1000;

@Controller(MARKETING_GO_ROUTE)
export class RestCampaignLinkController {
  constructor(private readonly followCampaignLinkService: FollowCampaignLinkService) {}

  @Get(':slug')
  async follow(@Param('slug') slug: string, @Query() query: Record<string, unknown>, @Req() req: Request, @Res() res: Response): Promise<void> {
    const result = await this.followCampaignLinkService.execute({
      slug,
      visitor: (req.cookies as Record<string, string> | undefined)?.[MARKETING_VISITOR_COOKIE] ?? null,
      ip: resolveClientIp({
        socketIp: req.ip,
        relayIp: req.headers[RELAY_IP_HEADER],
        relayKey: req.headers[RELAY_KEY_HEADER],
        secret: process.env.ACADEMYOS_RELAY_KEY,
      }),
      userAgent: req.headers['user-agent'] ?? null,
      referer: req.headers.referer ?? null,
      country: (req.headers['cf-ipcountry'] as string | undefined) ?? null,
      query,
    });

    const cookie = {
      maxAge: COOKIE_MAX_AGE_MS,
      path: '/',
      sameSite: 'lax' as const,
      httpOnly: false,
      secure: req.secure || req.headers['x-forwarded-proto'] === 'https',
      domain: process.env.REFERRAL_COOKIE_DOMAIN || undefined,
    };
    if (result.newVisitor) res.cookie(MARKETING_VISITOR_COOKIE, result.visitor, cookie);
    if (result.clickId) res.cookie(MARKETING_CLICK_COOKIE, result.clickId, cookie);
    res.setHeader('Cache-Control', 'no-store, private');
    res.setHeader('Referrer-Policy', 'no-referrer-when-downgrade');
    res.redirect(302, result.location);
  }
}

