import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AuthModule } from '../../auth/auth.module';
import { UsersModule } from '../../users/users.module';
import { AdminScopesModule } from '../admin-scopes/admin-scopes.module';
import { ImpersonationGrant, ImpersonationGrantSchema } from './schemas/impersonation-grant.schema';
import { FindImpersonationGrantsService, RedeemImpersonationService, StartImpersonationService } from './services';

@Module({
  imports: [
    MongooseModule.forFeature([{ name: ImpersonationGrant.name, schema: ImpersonationGrantSchema }]),
    AuthModule,
    UsersModule,
    AdminScopesModule,
  ],
  providers: [StartImpersonationService, RedeemImpersonationService, FindImpersonationGrantsService],
  exports: [StartImpersonationService, RedeemImpersonationService, FindImpersonationGrantsService],
})
export class AdminImpersonationModule {}
