import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import {
  PlatformAccount,
  PlatformAccountSchema,
} from './schemas/platform-account.schema';
import { HelpersModule } from 'src/shared/helpers/helpers.module';
import { SessionsModule } from 'src/domains/users/auth/sessions/sessions.module';
import { CountriesModule } from 'src/domains/metadata/countries/countries.module';
import {
  CountPlatformsStudentsService,
  EnrollAccountService,
  FindPlatformAccountNamesService,
  FindPlatformAccountService,
  ListPlatformStudentsService,
  SetStudentPhoneService,
  SetStudentStatusService,
  SummarizePlatformStudentsService,
  CountPlatformStudentsService,
  RememberStudentLocaleService,
  ManageProfileShareService,
  ManageStudentCardsService,
} from './services';

const services = [
  CountPlatformStudentsService,
  CountPlatformsStudentsService,
  FindPlatformAccountNamesService,
  EnrollAccountService,
  FindPlatformAccountService,
  ListPlatformStudentsService,
  SetStudentPhoneService,
  SetStudentStatusService,
  SummarizePlatformStudentsService,
  RememberStudentLocaleService,
  ManageProfileShareService,
  ManageStudentCardsService,
];

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: PlatformAccount.name, schema: PlatformAccountSchema },
    ]),
    HelpersModule,
    SessionsModule,
    CountriesModule,
  ],
  providers: [...services],
  exports: [MongooseModule, ...services],
})
export class PlatformAccountsModule {}
