import { TranslationsModule } from 'src/domains/translations/translations/translations.module';
import { Module } from '@nestjs/common';
import { TuitionModule } from 'src/domains/tuition/tuition/tuition.module';
import { AccessModule } from 'src/domains/courses/access/access.module';
import { CoursesModule } from 'src/domains/courses/courses/courses.module';
import { PlatformAccountsModule } from 'src/domains/accounts/platform-accounts/platform-accounts.module';
import { RenderModule } from 'src/domains/themes/render/render.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { StudentGroupsQuery } from './queries/student-groups.query';
import { StoreAccessResolver } from './queries/store-access.query';
import { AccessMutations } from './mutations/access.mutations';
import { InviteMutations } from './mutations/invite.mutations';

@Module({
  imports: [AccessModule, TuitionModule, CoursesModule, PlatformAccountsModule, RenderModule, GatewaySharedModule, TranslationsModule],
  providers: [StudentGroupsQuery, StoreAccessResolver, AccessMutations, InviteMutations],
})
export class ApiAccessModule {}
