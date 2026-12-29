import { Module } from '@nestjs/common';
import { MediaModule } from 'src/domains/media/media/media.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { PlatformMediaQuery } from './queries/platform-media.query';
import { MediaQuery } from './queries/media.query';
import { PlatformMediaUsageQuery } from './queries/platform-media-usage.query';
import { CreateMediaUploadMutation } from './mutations/create-media-upload.mutation';
import { ConfirmMediaUploadMutation } from './mutations/confirm-media-upload.mutation';
import { UpdateMediaMutation } from './mutations/update-media.mutation';
import { DeleteMediaMutation } from './mutations/delete-media.mutation';
import { ApiMediaFields } from './fields/media.fields';

const queries = [PlatformMediaQuery, MediaQuery, PlatformMediaUsageQuery];
const mutations = [CreateMediaUploadMutation, ConfirmMediaUploadMutation, UpdateMediaMutation, DeleteMediaMutation];

@Module({
  imports: [MediaModule, GatewaySharedModule],
  providers: [...queries, ...mutations, ApiMediaFields],
})
export class ApiMediaModule {}
