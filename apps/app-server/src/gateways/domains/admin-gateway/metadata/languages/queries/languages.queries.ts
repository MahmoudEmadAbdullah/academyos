import { UseGuards } from '@nestjs/common';
import { Args, ID, Query, Resolver } from '@nestjs/graphql';
import { FindAllLanguagesService, FindLanguageByIdService } from 'src/domains/metadata/languages/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { RequireScope } from 'src/gateways/shared/decorators';
import { AdminFindAllLanguagesInput } from '../inputs/language.inputs';
import { AdminLanguageResponse, AdminLanguagesResponse } from '../models/language.model';
import { AdminScope } from '@academyos/enums';

@Resolver()
export class LanguagesQuery {
  constructor(private readonly findAllLanguagesService: FindAllLanguagesService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.METADATA_READ)
  @Query(() => AdminLanguagesResponse, { name: 'languages' })
  async languages(@Args('input', { nullable: true }) input?: AdminFindAllLanguagesInput) {
    const result = await this.findAllLanguagesService.execute(input ?? {});
    return { success: true, message: 'تم جلب اللغات', ...result };
  }
}

@Resolver()
export class LanguageQuery {
  constructor(private readonly findLanguageByIdService: FindLanguageByIdService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.METADATA_READ)
  @Query(() => AdminLanguageResponse, { name: 'language' })
  async language(@Args('id', { type: () => ID }) id: string) {
    const language = await this.findLanguageByIdService.execute(id);
    return { success: true, message: 'تم جلب اللغة', language };
  }
}
