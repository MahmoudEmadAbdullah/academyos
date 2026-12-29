import { Controller, Get, Param, Res } from '@nestjs/common';
import type { Response } from 'express';
import { FILE_ROUTE } from 'src/shared/constants';
import { AuthorizeLessonPlaybackService } from 'src/domains/courses/access/services';
import { OpenMediaFileService } from 'src/domains/media/media/services';
import {
  CreateFileUrlService,
  StampPdfService,
  VerifyFileTokenService,
} from 'src/domains/cdn/files/services';
import { FindPlatformAccountService } from 'src/domains/accounts/platform-accounts/services';
import { AwsS3Service } from 'src/infra/aws/aws-s3.service';
import { LessonKind } from '@academyos/enums';

@Controller(FILE_ROUTE)
export class RestFileController {
  constructor(
    private readonly verifyFileTokenService: VerifyFileTokenService,
    private readonly authorizeLessonPlaybackService: AuthorizeLessonPlaybackService,
    private readonly openMediaFileService: OpenMediaFileService,
    private readonly createFileUrlService: CreateFileUrlService,
    private readonly stampPdfService: StampPdfService,
    private readonly findPlatformAccountService: FindPlatformAccountService,
    private readonly awsS3Service: AwsS3Service,
  ) {}

  @Get(':token')
  async open(@Param('token') token: string, @Res() res: Response) {
    const claims = this.verifyFileTokenService.execute(token);
    await this.authorizeLessonPlaybackService.execute({
      platform: claims.p,
      account: claims.a,
      platformAccount: claims.pa,
      sessionId: claims.sid,
      lesson: claims.l,
      media: claims.m,
      kind: LessonKind.FILE,
    });

    const file = await this.openMediaFileService.execute(claims.m, claims.p);

    if (file.mimetype === 'application/pdf') {
      const account = await this.findPlatformAccountService.byId(claims.p, claims.pa);
      const stamped = await this.stampPdfService.execute(
        await this.awsS3Service.getFile({ key: file.path }),
        account?.phone ?? claims.pa,
      );

      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', 'inline');
      res.setHeader('Cache-Control', 'no-store, private');
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
      res.send(stamped);
      return;
    }
    const url = await this.createFileUrlService.execute({
      key: file.path,
      filename: file.file,
      mimetype: file.mimetype,
    });

    res.setHeader('Cache-Control', 'no-store, private');
    res.setHeader('Referrer-Policy', 'no-referrer');
    res.redirect(302, url);
  }
}
