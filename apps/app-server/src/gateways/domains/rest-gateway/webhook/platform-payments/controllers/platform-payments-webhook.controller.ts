import { Body, Controller, Get, Headers, HttpCode, Param, Post, Query, Req, Res, type RawBodyRequest } from '@nestjs/common';
import type { Request, Response } from 'express';
import { PLATFORM_PAYMENT_WEBHOOKS_ROUTE } from 'src/shared/constants';
import {
  ReceivePaymentWebhookService,
  ResolvePaymentReturnService,
} from 'src/domains/webhook/platform-payments/services';

@Controller(PLATFORM_PAYMENT_WEBHOOKS_ROUTE)
export class RestPlatformPaymentsWebhookController {
  constructor(
    private readonly receivePaymentWebhookService: ReceivePaymentWebhookService,
    private readonly resolvePaymentReturnService: ResolvePaymentReturnService,
  ) {}

  @Post(':installation')
  @HttpCode(200)
  async receive(
    @Param('installation') installation: string,
    @Body() body: unknown,
    @Query() query: Record<string, unknown>,
    @Headers() headers: Record<string, string | string[] | undefined>,
    @Req() req: RawBodyRequest<Request>,
  ): Promise<{ received: true }> {
    await this.receivePaymentWebhookService.execute(installation, {
      body,
      query,
      headers,
      rawBody: req.rawBody?.toString('utf8') ?? null,
    });
    return { received: true };
  }

  @Get(':installation/return')
  async return(
    @Param('installation') installation: string,
    @Query() query: Record<string, unknown>,
    @Res() res: Response,
  ): Promise<void> {
    const target = await this.resolvePaymentReturnService.execute(installation, query);
    if (!target) {
      res.status(404).send('Not found');
      return;
    }
    res.redirect(302, target);
  }
}
