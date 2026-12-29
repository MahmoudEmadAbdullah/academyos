import { Query, Resolver } from '@nestjs/graphql';
import { FindAllLanguagesService } from 'src/domains/metadata/languages/services';
import { ApiLanguagesResponse } from '../models/language.model';

@Resolver()
export class LanguagesQuery {
  constructor(private readonly findAllLanguagesService: FindAllLanguagesService) {}

  @Query(() => ApiLanguagesResponse, { name: 'languages', description: 'كتالوج اللغات المفعّلة' })
  async languages() {
    const { data } = await this.findAllLanguagesService.execute({ active: true, limit: 100 });
    return { success: true, message: 'تم جلب اللغات', data };
  }
}
