import { Global, Module } from '@nestjs/common';
import { WhatsAppCloudService } from './whatsapp-cloud.service';

@Global()
@Module({
  providers: [WhatsAppCloudService],
  exports: [WhatsAppCloudService],
})
export class WhatsAppModule {}
