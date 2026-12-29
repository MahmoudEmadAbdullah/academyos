import { Module } from '@nestjs/common';
import { GuardiansDomainModule } from 'src/domains/guardians/guardians.module';
import { RestGuardiansController } from './controllers/guardians.controller';

@Module({
  imports: [GuardiansDomainModule],
  controllers: [RestGuardiansController],
})
export class RestGuardiansDomainModule {}
