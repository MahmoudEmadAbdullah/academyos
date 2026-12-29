import { Module } from '@nestjs/common';
import {
  BuildStreamPlaylistService,
  PackageHlsService,
  SignStreamTokenService,
  VerifyStreamTokenService,
} from './services';

const services = [PackageHlsService, BuildStreamPlaylistService, SignStreamTokenService, VerifyStreamTokenService];

@Module({
  providers: [...services],
  exports: [...services],
})
export class CdnStreamingModule {}
