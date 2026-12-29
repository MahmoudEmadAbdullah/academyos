import { AccessModule } from 'src/domains/courses/access/access.module';
import { ExamsDomainModule } from 'src/domains/exams/exams.module';
import { Module } from '@nestjs/common';
import { MyStudentCardQuery } from './queries/my-student-card.query';
import { PlatformResolverModule } from 'src/domains/platforms/platform-resolver/platform-resolver.module';
import { AccountAuthModule } from 'src/domains/accounts/account-auth/account-auth.module';
import { AccountsModule } from 'src/domains/accounts/accounts/accounts.module';
import { PlatformAccountsModule } from 'src/domains/accounts/platform-accounts/platform-accounts.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { ApiAuthModule } from '../../users/auth/auth.module';
import { StudentAuthMutations } from './mutations/student-auth.mutations';
import { UpdateStudentPhoneMutation } from './mutations/update-student-phone.mutation';
import { StudentMeQuery } from './queries/student-me.query';

@Module({
  imports: [
    PlatformResolverModule,
    AccountAuthModule,
    AccountsModule,
    PlatformAccountsModule,
    AccessModule,
    ExamsDomainModule,
    GatewaySharedModule,
    ApiAuthModule,
  ],
  providers: [StudentAuthMutations, UpdateStudentPhoneMutation, StudentMeQuery, MyStudentCardQuery],
})
export class ApiAccountAuthModule {}
