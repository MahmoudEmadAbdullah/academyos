import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { LanguagesModule } from 'src/domains/metadata/languages/languages.module';
import { PlatformLanguage, PlatformLanguageSchema } from './schemas/platform-language.schema';
import {
  FindPlatformLanguagesService,
  FindDefaultPlatformLanguageService,
  FindPlatformLanguageByIdService,
  AddPlatformLanguageService,
  InitPlatformLanguagesService,
  SetDefaultPlatformLanguageService,
  TogglePlatformLanguagePublishService,
  RemovePlatformLanguageService,
  RemovePlatformLanguagesService,
} from './services';

const services = [
  FindPlatformLanguagesService,
  FindDefaultPlatformLanguageService,
  FindPlatformLanguageByIdService,
  AddPlatformLanguageService,
  InitPlatformLanguagesService,
  SetDefaultPlatformLanguageService,
  TogglePlatformLanguagePublishService,
  RemovePlatformLanguageService,
  RemovePlatformLanguagesService,
];

@Module({
  imports: [
    MongooseModule.forFeature([{ name: PlatformLanguage.name, schema: PlatformLanguageSchema }]),
    LanguagesModule,
  ],
  providers: [...services],
  exports: [MongooseModule, ...services],
})
export class PlatformLanguagesModule {}
