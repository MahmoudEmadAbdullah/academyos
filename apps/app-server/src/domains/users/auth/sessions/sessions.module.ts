import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthSession, AuthSessionSchema } from './schemas/auth-session.schema';
import {
  CreateSessionService,
  RotateSessionService,
  VerifyAccessSessionService,
  RevokeSessionService,
  RevokeAllSessionsService,
  FindActiveSessionsService,
  RefreshCookieService,
} from './services';

const services = [
  CreateSessionService,
  RotateSessionService,
  VerifyAccessSessionService,
  RevokeSessionService,
  RevokeAllSessionsService,
  FindActiveSessionsService,
  RefreshCookieService,
];

@Module({
  imports: [
    MongooseModule.forFeature([{ name: AuthSession.name, schema: AuthSessionSchema }]),
  ],
  providers: [...services],
  exports: [...services],
})
export class SessionsModule {}
