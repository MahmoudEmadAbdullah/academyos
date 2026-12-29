import { Module } from '@nestjs/common';
import { ApiUsersModule } from './users/users.module';
import { ApiAuthModule } from './auth/auth.module';

@Module({
  imports: [ApiUsersModule, ApiAuthModule],
})
export class ApiUsersDomainModule {}
