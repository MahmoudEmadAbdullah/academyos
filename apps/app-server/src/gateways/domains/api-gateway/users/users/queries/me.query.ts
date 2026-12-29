import { UseGuards } from '@nestjs/common';
import { Query, Resolver } from '@nestjs/graphql';
import { AuthException } from 'src/shared/exceptions/auth.exception';
import { FindUserByIdService } from 'src/domains/users/users/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { CurrentUser } from 'src/gateways/shared/decorators';
import { ApiUserResponse } from '../models/user-response.model';
import { AuthErrorCode } from '@academyos/enums';

@Resolver()
export class MeQuery {
  constructor(private readonly findUserByIdService: FindUserByIdService) {}

  @UseGuards(GqlAuthGuard)
  @Query(() => ApiUserResponse, { name: 'me', description: 'المستخدم الحالي' })
  async me(@CurrentUser('_id') userId: string) {
    const user = await this.findUserByIdService.execute(userId);
    if (!user) throw new AuthException(AuthErrorCode.SESSION_REVOKED);
    return { success: true, message: 'تم جلب بيانات المستخدم', user };
  }
}
