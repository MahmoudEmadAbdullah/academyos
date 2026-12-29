import { Module, OnModuleInit } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Language, LanguageSchema } from './schemas/language.schema';
import {
  FindAllLanguagesService,
  FindLanguageByIdService,
  FindLanguageByCodeService,
  CreateLanguageService,
  UpdateLanguageService,
  DeleteLanguageService,
  EnsureDefaultLanguagesService,
} from './services';

const services = [
  FindAllLanguagesService,
  FindLanguageByIdService,
  FindLanguageByCodeService,
  CreateLanguageService,
  UpdateLanguageService,
  DeleteLanguageService,
  EnsureDefaultLanguagesService,
];

@Module({
  imports: [MongooseModule.forFeature([{ name: Language.name, schema: LanguageSchema }])],
  providers: [...services],
  exports: [MongooseModule, ...services],
})
export class LanguagesModule implements OnModuleInit {
  constructor(private readonly ensureDefaultLanguages: EnsureDefaultLanguagesService) {}

  async onModuleInit() {
    await this.ensureDefaultLanguages.execute();
  }
}
