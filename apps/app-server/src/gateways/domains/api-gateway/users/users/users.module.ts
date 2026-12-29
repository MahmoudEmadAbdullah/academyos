import { Module } from '@nestjs/common';
import { UsersModule } from 'src/domains/users/users/users.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { CountriesModule } from 'src/domains/metadata/countries/countries.module';
import { MeQuery } from './queries/me.query';
import { UpdateProfileMutation } from './mutations/update-profile.mutation';
import { AvatarUploadMutations } from './mutations/avatar-upload.mutations';
import { CdnDomainModule } from 'src/domains/cdn/cdn.module';

const queries = [MeQuery];
const mutations = [UpdateProfileMutation, AvatarUploadMutations];

@Module({
  imports: [UsersModule, CountriesModule, GatewaySharedModule, CdnDomainModule],
  providers: [...queries, ...mutations],
})
export class ApiUsersModule {}
