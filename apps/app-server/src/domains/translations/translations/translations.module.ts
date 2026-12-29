import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { Translation, TranslationSchema } from './schemas/translation.schema';
import { ApplyTranslationsService, FindTranslationsService, SaveTranslationService } from './services';

@Module({
  imports: [MongooseModule.forFeature([{ name: Translation.name, schema: TranslationSchema }])],
  providers: [FindTranslationsService, ApplyTranslationsService, SaveTranslationService],
  exports: [FindTranslationsService, ApplyTranslationsService, SaveTranslationService],
})
export class TranslationsModule {}
