import { Module } from '@nestjs/common';
import { PurgeSiteCacheService } from './services';

@Module({
  providers: [PurgeSiteCacheService],
  exports: [PurgeSiteCacheService],
})
export class SiteCacheModule {}
