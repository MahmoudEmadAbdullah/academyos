import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { PlatformLegalPage, PlatformLegalPageSchema } from './schemas/platform-legal-page.schema';
import { FindPlatformLegalPagesService, SavePlatformLegalPageService } from './services';

const services = [FindPlatformLegalPagesService, SavePlatformLegalPageService];

@Module({
  imports: [MongooseModule.forFeature([{ name: PlatformLegalPage.name, schema: PlatformLegalPageSchema }])],
  providers: [...services],
  exports: [MongooseModule, ...services],
})
export class PlatformLegalModule {}
