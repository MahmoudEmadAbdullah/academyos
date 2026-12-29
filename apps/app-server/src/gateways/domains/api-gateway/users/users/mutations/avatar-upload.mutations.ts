import { InternalServerErrorException, UseGuards } from '@nestjs/common';
import { Args, Mutation, Resolver } from '@nestjs/graphql';
import { CreateUploadUrlService } from 'src/domains/cdn/storage/services';
import { ConfirmUploadService } from 'src/domains/cdn/uploads/services';
import { GqlAuthGuard } from 'src/gateways/shared/guards/gql-auth.guard';
import { CurrentUser } from 'src/gateways/shared/decorators';
import {
  ApiConfirmAvatarUploadInput,
  ApiCreateAvatarUploadInput,
} from '../inputs/avatar-upload.input';
import { ApiAvatarUploadResponse } from '../models/avatar-upload.model';
import { ApiUserResponse } from '../models/user-response.model';
import { UploadPurpose } from '@academyos/enums';

@Resolver()
export class AvatarUploadMutations {
  constructor(
    private readonly createUploadUrlService: CreateUploadUrlService,
    private readonly confirmUploadService: ConfirmUploadService,
  ) {}

  @UseGuards(GqlAuthGuard)
  @Mutation(() => ApiAvatarUploadResponse, { name: 'createAvatarUpload' })
  async createAvatarUpload(
    @Args('input') input: ApiCreateAvatarUploadInput,
    @CurrentUser('_id') userId: string,
  ): Promise<ApiAvatarUploadResponse> {
    const upload = await this.createUploadUrlService.execute({
      purpose: UploadPurpose.USER_AVATAR,
      scope: { owner: userId },
      mimetype: input.mimetype,
      sizeInBytes: input.sizeInBytes,
    });
    return {
      success: true,
      message: 'ارفع الصورة على الرابط ثم أكّد',
      uploadUrl: upload.uploadUrl,
      key: upload.key,
      expiresInSec: upload.expiresInSec,
    };
  }

  @UseGuards(GqlAuthGuard)
  @Mutation(() => ApiUserResponse, {
    name: 'confirmAvatarUpload',
    description: 'بيحدّث صورة الحساب ويرجّع المستخدم بـavatarUrl الجديد',
  })
  async confirmAvatarUpload(
    @Args('input') input: ApiConfirmAvatarUploadInput,
    @CurrentUser('_id') userId: string,
  ) {
    const result = await this.confirmUploadService.execute({
      purpose: UploadPurpose.USER_AVATAR,
      scope: { owner: userId },
      key: input.key,
    });
    if (result?.purpose !== UploadPurpose.USER_AVATAR)
      throw new InternalServerErrorException('تعذّر تحديث الصورة');

    return { success: true, message: 'تم تحديث الصورة', user: result.user };
  }
}
