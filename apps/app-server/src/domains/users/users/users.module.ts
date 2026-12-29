import { Module } from '@nestjs/common';
import { DEFAULT_USER_AVATAR, userAvatarDirectory } from 'src/shared/constants';
import { cdnPublicUrl } from 'src/shared/utils/cdn.util';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from './schemas/user.schema';
import {
  CreateUserService,
  FindUserNamesService,
  FindUserByIdService,
  FindUserByPhoneService,
  FindUserByEmailService,
  SetUserPhoneService,
  SetUserEmailService,
  UpdateUserFcmTokenService,
  TouchUserLastSeenService,
  UpdateUserPasswordService,
  UpdateUserProfileService,
  UpdateUserAvatarService,
} from './services';
import { CdnVisibility } from '@academyos/enums';

const services = [
  CreateUserService,
  FindUserByIdService,
  FindUserNamesService,
  FindUserByPhoneService,
  FindUserByEmailService,
  SetUserPhoneService,
  SetUserEmailService,
  UpdateUserFcmTokenService,
  TouchUserLastSeenService,
  UpdateUserPasswordService,
  UpdateUserProfileService,
  UpdateUserAvatarService,
];

@Module({
  imports: [
    MongooseModule.forFeatureAsync([
      {
        name: User.name,
        useFactory: () => {
          const schema = UserSchema;
          schema.virtual('avatarUrl').get(function (this: { _id?: unknown; avatar?: string | null }) {
            if (!this.avatar || this.avatar === DEFAULT_USER_AVATAR || !this._id) return null;
            return cdnPublicUrl(`${CdnVisibility.PUBLIC}/${userAvatarDirectory(String(this._id))}/${this.avatar}`);
          });

          return schema;
        },
      },
    ]),
  ],
  providers: [...services],
  exports: [MongooseModule, ...services],
})
export class UsersModule {}
