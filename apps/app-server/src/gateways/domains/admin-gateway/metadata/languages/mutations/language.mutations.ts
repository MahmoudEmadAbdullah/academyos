import { UseGuards } from '@nestjs/common';
import { Args, ID, Mutation, Resolver } from '@nestjs/graphql';
import {
  CreateLanguageService,
  UpdateLanguageService,
  DeleteLanguageService,
} from 'src/domains/metadata/languages/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { AdminScopeGuard } from 'src/gateways/shared/guards/admin-scope.guard';
import { RequireScope } from 'src/gateways/shared/decorators';
import { AdminCreateLanguageInput, AdminUpdateLanguageInput } from '../inputs/language.inputs';
import { AdminLanguageResponse } from '../models/language.model';
import { AdminScope } from '@academyos/enums';

@Resolver()
export class CreateLanguageMutation {
  constructor(private readonly service: CreateLanguageService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.METADATA_WRITE)
  @Mutation(() => AdminLanguageResponse, { name: 'createLanguage' })
  async createLanguage(@Args('input') input: AdminCreateLanguageInput) {
    const language = await this.service.execute(input);
    return { success: true, message: 'تم إنشاء اللغة', language };
  }
}

@Resolver()
export class UpdateLanguageMutation {
  constructor(private readonly service: UpdateLanguageService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.METADATA_WRITE)
  @Mutation(() => AdminLanguageResponse, { name: 'updateLanguage' })
  async updateLanguage(@Args('id', { type: () => ID }) id: string, @Args('input') input: AdminUpdateLanguageInput) {
    const language = await this.service.execute(id, input);
    return { success: true, message: 'تم تعديل اللغة', language };
  }
}

@Resolver()
export class DeleteLanguageMutation {
  constructor(private readonly service: DeleteLanguageService) {}

  @UseGuards(GqlAuthGuard, AdminScopeGuard)
  @RequireScope(AdminScope.METADATA_WRITE)
  @Mutation(() => AdminLanguageResponse, { name: 'deleteLanguage' })
  async deleteLanguage(@Args('id', { type: () => ID }) id: string) {
    const language = await this.service.execute(id);
    return { success: true, message: 'تم حذف اللغة', language };
  }
}
