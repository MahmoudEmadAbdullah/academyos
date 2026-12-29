import { Module } from '@nestjs/common';
import { InstructorsModule } from 'src/domains/courses/instructors/instructors.module';
import { CountriesModule } from 'src/domains/metadata/countries/countries.module';
import { PlatformPermissionsModule } from 'src/domains/platforms/platform-permissions/platform-permissions.module';
import { PlatformTeamModule } from 'src/domains/platforms/platform-team/platform-team.module';
import { AuthModule } from 'src/domains/users/auth/auth.module';
import { UsersModule } from 'src/domains/users/users/users.module';
import { GatewaySharedModule } from 'src/gateways/shared/gateway-shared.module';
import { ApiAuthModule } from '../../users/auth/auth.module';
import { PlatformTeamResolver } from './platform-team.resolver';
import { StaffCodeResolver } from './staff-code.resolver';

@Module({
  imports: [
    PlatformTeamModule,
    PlatformPermissionsModule,
    GatewaySharedModule,
    InstructorsModule,
    UsersModule,
    CountriesModule,
    AuthModule,
    ApiAuthModule,
  ],
  providers: [PlatformTeamResolver, StaffCodeResolver],
})
export class ApiPlatformTeamModule {}
