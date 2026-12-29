import { Module } from '@nestjs/common';
import { SupportModule } from '../support/support.module';
import {
  DeleteContactMessageService,
  DeleteSupportChannelService,
  FindContactMessagesPageService,
  FindSupportChannelsService,
  SaveSupportChannelService,
  UpdateContactMessageService,
} from './services';

const services = [
  FindSupportChannelsService,
  SaveSupportChannelService,
  DeleteSupportChannelService,
  FindContactMessagesPageService,
  UpdateContactMessageService,
  DeleteContactMessageService,
];

@Module({
  imports: [SupportModule],
  providers: services,
  exports: services,
})
export class AdminSupportModule {}
