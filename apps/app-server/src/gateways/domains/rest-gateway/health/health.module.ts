import { Module } from '@nestjs/common';
import { RestHealthController } from './health.controller';

@Module({ controllers: [RestHealthController] })
export class RestHealthModule {}
