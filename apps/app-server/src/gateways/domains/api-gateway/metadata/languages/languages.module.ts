import { Module } from '@nestjs/common';
import { LanguagesModule } from 'src/domains/metadata/languages/languages.module';
import { LanguagesQuery } from './queries/languages.query';

@Module({
  imports: [LanguagesModule],
  providers: [LanguagesQuery],
})
export class ApiLanguagesModule {}
