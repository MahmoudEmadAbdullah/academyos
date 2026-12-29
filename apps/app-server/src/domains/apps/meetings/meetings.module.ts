import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { GoogleMeetProvider } from './providers/google-meet.provider';
import { ZoomMeetingProvider } from './providers/zoom.provider';
import { MeetingConnection, MeetingConnectionSchema } from './schemas/meeting-connection.schema';
import {
  ConnectMeetingAppService,
  DisconnectMeetingAppService,
  FindMeetingConnectionsService,
  MeetingProvidersService,
  MeetingTokenService,
  ScheduleMeetingsService,
} from './services';

const services = [
  MeetingProvidersService,
  MeetingTokenService,
  ConnectMeetingAppService,
  FindMeetingConnectionsService,
  DisconnectMeetingAppService,
  ScheduleMeetingsService,
];

@Module({
  imports: [MongooseModule.forFeature([{ name: MeetingConnection.name, schema: MeetingConnectionSchema }])],
  providers: [ZoomMeetingProvider, GoogleMeetProvider, ...services],
  exports: services,
})
export class AppsMeetingsModule {}
