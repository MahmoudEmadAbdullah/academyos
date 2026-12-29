import { Module } from '@nestjs/common';
import { AppsCatalogModule } from './catalog/catalog.module';
import { AppsMeetingsModule } from './meetings/meetings.module';

@Module({
  imports: [AppsCatalogModule, AppsMeetingsModule],
  exports: [AppsCatalogModule, AppsMeetingsModule],
})
export class AppsDomainModule {}
