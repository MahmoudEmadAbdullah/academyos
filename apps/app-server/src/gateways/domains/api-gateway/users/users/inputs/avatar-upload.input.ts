import { Field, InputType, Int } from '@nestjs/graphql';
import { IsIn, IsInt, IsString, Max, MaxLength, Min } from 'class-validator';
import { USER_AVATAR_MAX_BYTES, USER_AVATAR_MIMES } from '@academyos/constants';

@InputType('ApiCreateAvatarUploadInput')
export class ApiCreateAvatarUploadInput {
  @Field(() => String, { description: 'image/jpeg أو image/png أو image/webp' })
  @IsString()
  @IsIn([...USER_AVATAR_MIMES])
  mimetype: string;

  @Field(() => Int)
  @IsInt()
  @Min(1)
  @Max(USER_AVATAR_MAX_BYTES)
  sizeInBytes: number;
}

@InputType('ApiConfirmAvatarUploadInput')
export class ApiConfirmAvatarUploadInput {
  @Field(() => String, {
    description: '`key` اللي رجع من `createAvatarUpload`',
  })
  @IsString()
  @MaxLength(300)
  key: string;
}
