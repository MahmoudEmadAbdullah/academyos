import { Module } from '@nestjs/common';
import { RestStreamModule } from './stream/stream.module';
import { RestFilesModule } from './files/files.module';

@Module({ imports: [RestStreamModule, RestFilesModule] })
export class RestCdnDomainModule {}
