import { Module } from '@nestjs/common';
import { CreateFileUrlService, SignFileTokenService, StampPdfService, VerifyFileTokenService } from './services';

const services = [SignFileTokenService, VerifyFileTokenService, CreateFileUrlService, StampPdfService];

@Module({
  providers: [...services],
  exports: [...services],
})
export class CdnFilesModule {}
