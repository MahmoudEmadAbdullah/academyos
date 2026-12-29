import { Module } from '@nestjs/common';
import { CdnFilesModule } from 'src/domains/cdn/files/files.module';
import { MediaModule } from 'src/domains/media/media/media.module';
import { AccessModule } from 'src/domains/courses/access/access.module';
import { PlatformAccountsModule } from 'src/domains/accounts/platform-accounts/platform-accounts.module';
import { RestFileController } from './controllers/file.controller';

@Module({
  imports: [CdnFilesModule, MediaModule, AccessModule, PlatformAccountsModule],
  controllers: [RestFileController],
})
export class RestFilesModule {}
