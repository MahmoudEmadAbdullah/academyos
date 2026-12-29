import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ContactMessage, ContactMessageSchema } from './schemas/contact-message.schema';
import { SupportChannel, SupportChannelSchema } from './schemas/support-channel.schema';
import { FindActiveSupportChannelsService, SubmitContactMessageService } from './services';

const services = [FindActiveSupportChannelsService, SubmitContactMessageService];

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: SupportChannel.name, schema: SupportChannelSchema },
      { name: ContactMessage.name, schema: ContactMessageSchema },
    ]),
  ],
  providers: services,
  exports: [...services, MongooseModule],
})
export class SupportModule {}
