import { Module } from '@nestjs/common';
import { BlogModule } from './blog/blog.module';

@Module({
  imports: [BlogModule],
  exports: [BlogModule],
})
export class BlogDomainModule {}
