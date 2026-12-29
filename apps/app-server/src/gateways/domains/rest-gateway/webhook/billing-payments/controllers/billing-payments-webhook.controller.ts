import { Body, Controller, Get, Headers, HttpCode, Param, Post, Query, Req, Res, type RawBodyRequest } from '@nestjs/common';
import type { Request, Response } from 'express';
import { BILLING_PAYMENT_WEBHOOKS_ROUTE } from 'src/shared/constants';
import { RELAY_IP_HEADER, RELAY_KEY_HEADER, resolveClientIp } from 'src/shared/utils/client-ip.util';
import {
  ReceiveBillingWebhookService,
  ResolveBillingReturnService,
} from 'src/domains/webhook/billing-payments/services';

@Controller(BILLING_PAYMENT_WEBHOOKS_ROUTE)
export class RestBillingPaymentsWebhookController {
  constructor(
    private readonly receiveBillingWebhookService: ReceiveBillingWebhookService,
    private readonly resolveBillingReturnService: ResolveBillingReturnService,
  ) {}

  @Post(':provider')
  @HttpCode(200)
  async receive(
    @Param('provider') provider: string,
    @Body() body: unknown,
    @Query() query: Record<string, unknown>,
    @Headers() headers: Record<string, string | string[] | undefined>,
    @Req() req: RawBodyRequest<Request>,
  ): Promise<{ received: true }> {
    await this.receiveBillingWebhookService.execute(
      provider,
      { body, query, headers, rawBody: req.rawBody?.toString('utf8') ?? null },
      clientIp(req),
    );
    return { received: true };
  }

  @Get(':provider/return')
  async return(
    @Param('provider') provider: string,
    @Query() query: Record<string, unknown>,
    @Req() req: Request,
    @Res() res: Response,
  ): Promise<void> {
    res.redirect(302, await this.resolveBillingReturnService.execute(provider, query, clientIp(req)));
  }
}

const clientIp = (req: Request): string | null =>
  resolveClientIp({
    socketIp: req.ip,
    relayIp: req.headers[RELAY_IP_HEADER],
    relayKey: req.headers[RELAY_KEY_HEADER],
    secret: process.env.ACADEMYOS_RELAY_KEY,
  });
