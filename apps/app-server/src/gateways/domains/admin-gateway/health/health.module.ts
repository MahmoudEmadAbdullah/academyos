import { Module } from '@nestjs/common';
import { HealthQuery } from './queries/health.query';

@Module({
  providers: [HealthQuery],
})
export class AdminHealthModule {}
