import { UseGuards } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { UpdateUserProfileService } from 'src/domains/users/users/services';
import { FindCountryByIdService } from 'src/domains/metadata/countries/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { CurrentUser } from 'src/gateways/shared/decorators';
import { ApiUpdateProfileInput } from '../inputs/update-profile.input';
import { ApiUserResponse } from '../models/user-response.model';

@Resolver()
export class UpdateProfileMutation {
  constructor(
    private readonly updateUserProfileService: UpdateUserProfileService,
    private readonly findCountryByIdService: FindCountryByIdService,
  ) {}

  @UseGuards(GqlAuthGuard)
  @Mutation(() => ApiUserResponse, { name: 'updateProfile', description: 'الاسم · الجنس · تاريخ الميلاد · اللغة · الدولة' })
  async updateProfile(@Args('input') input: ApiUpdateProfileInput, @CurrentUser('_id') userId: string) {
    if (input.country) await this.findCountryByIdService.execute(input.country);
    const user = await this.updateUserProfileService.execute(userId, input);
    return { success: true, message: 'تم تحديث البيانات', user };
  }
}
