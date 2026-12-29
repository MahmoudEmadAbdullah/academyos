import { Module } from '@nestjs/common';
import { LanguagesModule } from 'src/domains/metadata/languages/languages.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { LanguagesQuery, LanguageQuery } from './queries/languages.queries';
import { CreateLanguageMutation, UpdateLanguageMutation, DeleteLanguageMutation } from './mutations/language.mutations';

const queries = [LanguagesQuery, LanguageQuery];
const mutations = [CreateLanguageMutation, UpdateLanguageMutation, DeleteLanguageMutation];

@Module({
  imports: [LanguagesModule, GatewaySharedModule],
  providers: [...queries, ...mutations],
})
export class AdminLanguagesGatewayModule {}
