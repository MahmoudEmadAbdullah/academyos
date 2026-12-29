import { Module } from '@nestjs/common';
import { ApiMediaModule } from './media/media.module';

@Module({ imports: [ApiMediaModule] })
export class ApiMediaDomainModule {}
