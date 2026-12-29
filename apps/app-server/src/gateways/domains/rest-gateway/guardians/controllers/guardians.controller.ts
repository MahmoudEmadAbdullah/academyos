import { Body, Controller, ForbiddenException, Get, HttpCode, Post, Query, Req, Res } from '@nestjs/common';
import type { Request, Response } from 'express';
import { GuardianOptOutService } from 'src/domains/guardians/services';
import { WhatsAppCloudService } from 'src/infra/whatsapp/whatsapp-cloud.service';
import { GUARDIAN_OPT_OUT_ROUTE, WHATSAPP_WEBHOOK_ROUTE } from 'src/shared/constants';

const page = (title: string, text: string) =>
  `<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${title}</title>` +
  `<body style="font-family:system-ui,Tahoma,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;background:#f6f7f9;color:#1d2433">` +
  `<main style="max-width:420px;padding:28px;background:#fff;border-radius:16px;box-shadow:0 2px 12px #0001;text-align:center"><h1 style="font-size:20px">${title}</h1><p>${text}</p></main></body></html>`;

@Controller()
export class RestGuardiansController {
  constructor(
    private readonly guardianOptOutService: GuardianOptOutService,
    private readonly whatsAppCloudService: WhatsAppCloudService,
  ) {}

  @Get(GUARDIAN_OPT_OUT_ROUTE)
  async optOut(@Query('t') token: string, @Res() res: Response): Promise<void> {
    const done = await this.guardianOptOutService.byToken(token ?? '');
    res.setHeader('Cache-Control', 'no-store, private');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res
      .status(done ? 200 : 400)
      .type('html')
      .send(
        done
          ? page('تم إيقاف الرسائل', 'لن تصلكم رسائل النتائج والملخّصات عن هذا الطالب بعد الآن. يمكن للمنصّة إعادتها بعد موافقتكم من جديد.')
          : page('الرابط غير صالح', 'تعذّر التحقّق من رابط الإيقاف. يُرجى التواصل مع المنصّة.'),
      );
  }

  @Get(WHATSAPP_WEBHOOK_ROUTE)
  verify(@Query('hub.mode') mode: string, @Query('hub.verify_token') token: string, @Query('hub.challenge') challenge: string, @Res() res: Response): void {
    if (mode !== 'subscribe' || !this.whatsAppCloudService.verifyToken(token)) {
      res.status(403).send('forbidden');
      return;
    }
    res.status(200).type('text/plain').send(challenge ?? '');
  }

  @Post(WHATSAPP_WEBHOOK_ROUTE)
  @HttpCode(200)
  async events(@Body() body: unknown, @Req() req: Request & { rawBody?: Buffer }): Promise<{ ok: true }> {
    const signature = req.headers['x-hub-signature-256'];
    if (!this.whatsAppCloudService.verifySignature(req.rawBody?.toString('utf8') ?? null, Array.isArray(signature) ? signature[0] : signature)) {
      throw new ForbiddenException('invalid signature');
    }
    await this.guardianOptOutService.applyWhatsApp(body as never);
    return { ok: true };
  }
}
